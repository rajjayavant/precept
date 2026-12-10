import type { Dataset, Group, Id } from '../types/domain'
import type { ValidationError } from '../types/engine'
import { isISODate } from '../lib/dates'
import { findCycle } from '../lib/graph'
import { uniqueSorted } from '../lib/sort'
import { conditionGroupRefs } from '../engine/conditions'
import { validateCondition } from './condition'

/** Everything wrong with a group record before it is saved, including inGroup cycles. */
export function validateGroup(data: Dataset, group: Group): ValidationError[] {
  const errors: ValidationError[] = []
  const add = (field: string, message: string) => errors.push({ field, message })

  if (!group.name.trim()) add('name', 'Give the group a name')
  if (!isISODate(group.validFrom)) add('validFrom', 'Start date must be YYYY-MM-DD')
  if (group.validTo !== null && (!isISODate(group.validTo) || group.validTo <= group.validFrom)) {
    add('validTo', 'End date must be a YYYY-MM-DD date after the start date')
  }
  if (group.condition === null) return errors

  errors.push(...validateCondition(data, group.condition, 'condition', [group.groupId]))

  // Graph as it will be from the new record's start: other groups' records still in effect
  // then (or later), plus this group's new condition.
  const edges = new Map<Id, Id[]>()
  for (const g of data.groups) {
    if (g.groupId === group.groupId || (g.validTo !== null && g.validTo <= group.validFrom)) continue
    edges.set(g.groupId, uniqueSorted([...(edges.get(g.groupId) ?? []), ...conditionGroupRefs(g.condition)]))
  }
  edges.set(group.groupId, conditionGroupRefs(group.condition))
  const cycle = findCycle(group.groupId, edges)
  if (cycle) {
    const name = (id: Id) => (id === group.groupId ? group.name : data.groups.find((g) => g.groupId === id)?.name ?? id)
    add('condition', `Group conditions would form a loop: ${cycle.map(name).join(' → ')}`)
  }
  return errors
}

import type { Dataset, Group, Id } from '../types/domain'
import type { ValidationError } from '../types/engine'
import { isISODate } from '../lib/dates'
import { findCycle } from '../lib/graph'
import { uniqueSorted } from '../lib/sort'
import { conditionGroupRefs } from '../engine/conditions'
import { validateCondition } from './condition'

/**
 * Everything wrong with a group record before it is saved, including inGroup cycles.
 * `newIncludes` are people picked in the same change (a new group created with picks).
 */
export function validateGroup(data: Dataset, group: Group, newIncludes: readonly Id[] = []): ValidationError[] {
  const errors: ValidationError[] = []
  const add = (field: string, message: string) => errors.push({ field, message })

  if (!group.name.trim()) add('name', 'Give the group a name')
  if (!isISODate(group.validFrom)) add('validFrom', 'Start date must be YYYY-MM-DD')
  if (group.validTo !== null && (!isISODate(group.validTo) || group.validTo <= group.validFrom)) {
    add('validTo', 'End date must be a YYYY-MM-DD date after the start date')
  }
  if (group.condition === null) {
    const picked = newIncludes.length > 0 || data.groupPicks.some((p) =>
      p.groupId === group.groupId && p.mode === 'include' && (p.validTo === null || p.validTo > group.validFrom))
    if (!picked) add('condition', 'Add a condition or pick at least one person')
    return errors
  }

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
    // cycle = [this group, the group it refers to, ..., this group]
    const name = (id: Id) => (id === group.groupId ? group.name : data.groups.find((g) => g.groupId === id)?.name ?? id)
    const target = cycle[1] ?? group.groupId
    add('condition', target === group.groupId
      ? `This group can't include itself`
      : `This group can't include "${name(target)}", because that group already includes this one (${cycle.map(name).join(' → ')})`)
  }
  return errors
}

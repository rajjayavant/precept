// Group membership on a date, and the evaluation scope that caches facts and memberships
// for one (dataset, date) pair. Cycles through inGroup are detected up front: a group on a
// cycle never matches by condition (hand-picks still apply), so evaluation always terminates.
import type { Condition } from '../types/condition'
import type { Dataset, ISODate, Id } from '../types/domain'
import type { EmployeeFacts, EvaluationResult, ResolvedGroup } from '../types/engine'
import { cyclicNodes } from '../lib/graph'
import { byKey, sortedBy, uniqueSorted } from '../lib/sort'
import { conditionGroupRefs, evaluateCondition } from './conditions'
import { buildFacts } from './facts'
import {
  allEmployeeIds, allGroupIds, employeeName, groupRecordOn, isEmployedOn, picksOn,
} from './records'

export type MembershipVia = 'condition' | 'picked'

export interface Scope {
  readonly data: Dataset
  readonly date: ISODate
  facts(employeeId: Id): EmployeeFacts | null
  employed(employeeId: Id): boolean
  evaluate(condition: Condition, employeeId: Id): EvaluationResult
  membership(groupId: Id, employeeId: Id): MembershipVia | null
  groupsOf(employeeId: Id): ResolvedGroup[]
}

/** Group reference edges between group records valid on `date`. */
function groupEdgesOn(data: Dataset, date: ISODate): Map<Id, Id[]> {
  const edges = new Map<Id, Id[]>()
  for (const id of allGroupIds(data)) edges.set(id, conditionGroupRefs(groupRecordOn(data, id, date)?.condition ?? null))
  return edges
}

export function createScope(data: Dataset, date: ISODate): Scope {
  const factsCache = new Map<Id, EmployeeFacts | null>()
  const memberCache = new Map<string, MembershipVia | null>()
  const inProgress = new Set<string>()
  const cyclic = cyclicNodes(groupEdgesOn(data, date))

  const scope: Scope = {
    data,
    date,
    facts(employeeId) {
      if (!factsCache.has(employeeId)) factsCache.set(employeeId, buildFacts(data, employeeId, date))
      return factsCache.get(employeeId) ?? null
    },
    employed(employeeId) {
      return isEmployedOn(scope.facts(employeeId)?.employee, date)
    },
    evaluate(condition, employeeId) {
      const facts = scope.facts(employeeId)
      return evaluateCondition(condition, {
        employeeId,
        values: facts?.values ?? {},
        isMember: (groupId) => scope.membership(groupId, employeeId) !== null,
        groupName: (groupId) => groupRecordOn(data, groupId, date)?.name ?? groupId,
        employeeName: (id) => employeeName(data, id, date),
      })
    },
    membership(groupId, employeeId) {
      const key = `${groupId}|${employeeId}|${date}`
      if (memberCache.has(key)) return memberCache.get(key) ?? null
      if (inProgress.has(key)) return null // defensive: cycles are already excluded above
      inProgress.add(key)
      const result = computeMembership(groupId, employeeId)
      inProgress.delete(key)
      memberCache.set(key, result)
      return result
    },
    groupsOf(employeeId) {
      const groups: ResolvedGroup[] = []
      for (const groupId of allGroupIds(data)) {
        const via = scope.membership(groupId, employeeId)
        const record = groupRecordOn(data, groupId, date)
        if (via && record) groups.push({ groupId, name: record.name, via })
      }
      return sortedBy(groups, byKey((g) => g.name), byKey((g) => g.groupId))
    },
  }

  function computeMembership(groupId: Id, employeeId: Id): MembershipVia | null {
    if (!scope.employed(employeeId)) return null
    const record = groupRecordOn(data, groupId, date)
    if (!record) return null
    const picks = picksOn(data, groupId, employeeId, date)
    if (picks.some((p) => p.mode === 'exclude')) return null
    if (picks.some((p) => p.mode === 'include')) return 'picked'
    if (record.condition === null || cyclic.has(groupId)) return null
    return scope.evaluate(record.condition, employeeId).matched ? 'condition' : null
  }

  return scope
}

/** Ids of the members of a group on a date, sorted. */
export function groupMembersOn(data: Dataset, groupId: Id, date: ISODate): Id[] {
  const scope = createScope(data, date)
  return allEmployeeIds(data).filter((id) => scope.membership(groupId, id) !== null)
}

/** Groups whose condition references `groupId`, directly or transitively (any record), sorted. */
export function dependentGroups(data: Dataset, groupId: Id): Id[] {
  const found = new Set<Id>()
  const queue = [groupId]
  while (queue.length) {
    const target = queue.shift()
    for (const g of data.groups) {
      if (found.has(g.groupId) || g.groupId === groupId) continue
      if (target !== undefined && conditionGroupRefs(g.condition).includes(target)) {
        found.add(g.groupId)
        queue.push(g.groupId)
      }
    }
  }
  return uniqueSorted(found)
}

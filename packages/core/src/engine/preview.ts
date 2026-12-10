// preview: what a change would do to people's policies, before anything is saved.
import type { Dataset, Id } from '../types/domain'
import type { AssignmentDiff, Change, ResolvedPolicy, ResolveResult } from '../types/engine'
import { uniqueSorted } from '../lib/sort'
import { applyChange } from './changes'
import { effectiveDateOf, impactedEmployees } from './impact'
import { findCategory } from './records'
import { resolve } from './resolve'

export function preview(data: Dataset, change: Change): AssignmentDiff[] {
  // A draft rule is previewed as if it were activated.
  const effective: Change = change.type === 'rule_saved' && change.rule.status === 'draft'
    ? { ...change, rule: { ...change.rule, status: 'active' } }
    : change
  const after = applyChange(data, effective)
  const ids = impactedEmployees(data, after, effective)
  const date = effectiveDateOf(effective)
  const before = resolve(data, ids, date)
  const later = resolve(after, ids, date)
  const diffs: AssignmentDiff[] = []
  ids.forEach((_, i) => {
    const b = before[i], a = later[i]
    if (!b || !a) return
    const d = diffResults(after, b, a)
    if (hasDifference(d)) diffs.push(d)
  })
  return diffs
}

function diffResults(data: Dataset, before: ResolveResult, after: ResolveResult): AssignmentDiff {
  const gained: ResolvedPolicy[] = []
  const lost: ResolvedPolicy[] = []
  const switched: AssignmentDiff['switched'] = []
  const has = (list: readonly ResolvedPolicy[], p: ResolvedPolicy) => list.some((q) => q.policyId === p.policyId)
  const isOne = (p: ResolvedPolicy) => findCategory(data, p.categoryKey)?.limit === 'one'

  for (const p of after.policies) {
    if (has(before.policies, p)) continue
    const previous = isOne(p) ? before.policies.find((q) => q.categoryKey === p.categoryKey) : undefined
    if (previous) switched.push({ from: previous, to: p })
    else gained.push(p)
  }
  for (const p of before.policies) {
    if (has(after.policies, p)) continue
    if (!(isOne(p) && after.policies.some((q) => q.categoryKey === p.categoryKey))) lost.push(p)
  }

  const from = before.manager?.employeeId ?? null
  const to = after.manager?.employeeId ?? null
  const groupIds = (r: ResolveResult) => new Set(r.groups.map((g) => g.groupId))
  const bg = groupIds(before), ag = groupIds(after)
  return {
    employeeId: after.employeeId,
    name: after.name || before.name,
    effectiveFrom: after.date,
    gained,
    lost,
    switched,
    managerChanged: from === to ? null : { from, to },
    groupsGained: uniqueSorted([...ag].filter((g: Id) => !bg.has(g))),
    groupsLost: uniqueSorted([...bg].filter((g: Id) => !ag.has(g))),
  }
}

function hasDifference(d: AssignmentDiff): boolean {
  return d.gained.length + d.lost.length + d.switched.length + d.groupsGained.length + d.groupsLost.length > 0
    || d.managerChanged !== null
}

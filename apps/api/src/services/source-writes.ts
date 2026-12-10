// Statements that turn the stored source tables from `before` into `after` (the result of
// applyChange). applyChange only appends records or rewrites existing ones (closing them),
// so a keyed diff is enough (rules can also lose a draft). Deletes, then updates go first so a record is closed before its successor
// is inserted (one open record per id is enforced by a unique index).
import type { Dataset } from '@hr/core'
import { statements as st, type SqlStatement } from '@hr/db'
import { conflict } from '../lib/errors'

interface Dated { validFrom: string; validTo: string | null }
const emptied = (r: Dated) => r.validTo !== null && r.validTo <= r.validFrom

function diff<T>(before: readonly T[], after: readonly T[], key: (t: T) => string) {
  const old = new Map(before.map((b) => [key(b), JSON.stringify(b)]))
  const kept = new Set(after.map(key))
  return {
    removed: before.filter((b) => !kept.has(key(b))),
    inserted: after.filter((a) => !old.has(key(a))),
    updated: after.filter((a) => old.has(key(a)) && old.get(key(a)) !== JSON.stringify(a)),
  }
}

export function sourceStatements(before: Dataset, after: Dataset): SqlStatement[] {
  const deletes: SqlStatement[] = []
  const updates: SqlStatement[] = []
  const inserts: SqlStatement[] = []
  const categoryOf = (policyId: string) => after.policies.find((p) => p.policyId === policyId)?.categoryKey ?? ''

  const employees = diff(before.employees, after.employees, (e) => `${e.employeeId}|${e.validFrom}`)
  updates.push(...employees.updated.map(st.updateEmployee))
  inserts.push(...employees.inserted.map(st.insertEmployee))

  const rules = diff(before.rules, after.rules, (r) => r.ruleId)
  deletes.push(...rules.removed.map((r) => st.deleteRule(r.ruleId)))
  for (const r of rules.updated) {
    if (emptied(r)) throw conflict(`"${r.name}" v${r.version} starts on ${r.validFrom}; choose an effective date after that`)
    updates.push(st.updateRule(r, categoryOf(r.policyId)))
  }
  inserts.push(...rules.inserted.map((r) => st.insertRule(r, categoryOf(r.policyId))))

  const groups = diff(before.groups, after.groups, (g) => `${g.groupId}|${g.validFrom}`)
  updates.push(...groups.updated.map((g) => (emptied(g) ? st.deleteGroup(g) : st.updateGroup(g))))
  inserts.push(...groups.inserted.map(st.insertGroup))

  const picks = diff(before.groupPicks, after.groupPicks, (p) => `${p.groupId}|${p.employeeId}|${p.validFrom}|${p.mode}`)
  updates.push(...picks.updated.map((p) => (emptied(p) ? st.deletePick(p) : st.updatePick(p))))
  inserts.push(...picks.inserted.map(st.insertPick))

  // Policies are inserted before category updates could point a default at them.
  const policies = diff(before.policies, after.policies, (p) => p.policyId)
  const policyWrites = [...policies.inserted.map(st.insertPolicy), ...policies.updated.map(st.updatePolicy)]
  const categories = diff(before.categories, after.categories, (c) => c.categoryKey)
  updates.push(...categories.updated.map(st.updateCategory))

  return [...deletes, ...policyWrites, ...updates, ...inserts]
}

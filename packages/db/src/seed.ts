// Seed statements from a Dataset: source tables, users, and the assignment history up to
// `today`, each with a change_log entry caused by one root "Initial import" entry.
// Ids are derived from content, so the output is identical every time.
import { buildAssignmentTimeline, type Assignment, type ChangeLogEntry, type Dataset, type ISODate, type User } from '@hr/core'
import type { SqlStatement } from './client'
import { stableId } from './ids'
import { statements as st } from './repository/statements'

export const SEED_ROOT_CHANGE_ID = 'chg_seed_root'

export function buildSeedStatements(data: Dataset, users: readonly User[], today: ISODate): SqlStatement[] {
  const at = `${today}T00:00:00.000Z`
  const root: ChangeLogEntry = {
    changeId: SEED_ROOT_CHANGE_ID, at, actorId: 'system', objectType: 'policy', objectId: 'initial_import',
    action: 'created', before: null, after: null, causedBy: null, note: 'Initial import',
  }
  const entry = (objectType: ChangeLogEntry['objectType'], objectId: string, action: ChangeLogEntry['action'], after: unknown, key: string): ChangeLogEntry => ({
    changeId: stableId('chg', objectType, key), at, actorId: 'system', objectType, objectId, action,
    before: null, after, causedBy: SEED_ROOT_CHANGE_ID, note: null,
  })
  const categoryOf = new Map(data.policies.map((p) => [p.policyId, p.categoryKey]))
  const out: SqlStatement[] = [st.insertChange(root)]
  const log: ChangeLogEntry[] = []

  // Categories without defaults, then policies, then defaults (circular foreign key).
  for (const c of data.categories) out.push(st.insertCategory(c))
  for (const p of data.policies) {
    out.push(st.insertPolicy(p))
    log.push(entry('policy', p.policyId, 'created', p, p.policyId))
  }
  for (const c of data.categories) if (c.defaultPolicyId) out.push(st.setCategoryDefault(c.categoryKey, c.defaultPolicyId))

  for (const e of data.employees) {
    out.push(st.insertEmployee(e))
    log.push(entry('employee', e.employeeId, 'created', e, `${e.employeeId}@${e.validFrom}`))
  }
  for (const g of data.groups) {
    out.push(st.insertGroup(g))
    log.push(entry('group', g.groupId, 'created', g, `${g.groupId}@${g.validFrom}`))
  }
  for (const p of data.groupPicks) {
    out.push(st.insertPick(p))
    log.push(entry('group_pick', p.groupId, 'created', p, `${p.groupId}:${p.employeeId}@${p.validFrom}`))
  }
  for (const r of data.rules) {
    out.push(st.insertRule(r, categoryOf.get(r.policyId) ?? ''))
    log.push(entry('rule', r.ruleKey, 'created', r, r.ruleId))
  }
  for (const u of users) out.push(st.insertUser(u))
  out.push(...log.map(st.insertChange))

  const ids = [...new Set(data.employees.map((e) => e.employeeId))]
  const earliest = data.employees.reduce((min, e) => (e.joinDate < min ? e.joinDate : min), today)
  for (const s of buildAssignmentTimeline(data, ids, earliest, today)) {
    const assignmentId = stableId('asg', s.employeeId, s.policyId, s.via, s.ruleId, s.validFrom)
    const change = entry('assignment', assignmentId, 'assigned', null, assignmentId)
    const assignment: Assignment = { ...s, assignmentId, changeId: change.changeId }
    out.push(st.insertChange({ ...change, after: assignment }), st.insertAssignment(assignment))
  }
  return out
}

function literal(value: unknown): string {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (typeof value === 'string') return `'${value.replaceAll("'", "''")}'`
  throw new TypeError(`Cannot write ${typeof value} as a SQL literal`)
}

/** Inline parameters to produce a plain SQL script (for wrangler d1 execute --file). */
export function toSqlScript(statements: readonly SqlStatement[], header = ''): string {
  const body = statements.map((s) => {
    let i = 0
    return `${s.sql.replace(/\?/g, () => literal(s.params[i++]))};`
  })
  return `${header}${body.join('\n')}\n`
}

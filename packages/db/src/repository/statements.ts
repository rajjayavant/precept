// Write statement builders. They return SqlStatement objects and never execute anything:
// services combine them into one atomic batch.
import type { Assignment, ChangeLogEntry, Employee, Group, GroupPick, ISODate, Id, Policy, PolicyCategory, Rule, User } from '@hr/core'
import type { SqlStatement } from '../client'
import {
  assignmentToRow, categoryToRow, changeToRow, employeeToRow, groupToRow, pickToRow, policyToRow, ruleToRow, userToRow,
} from '../mappers'

function insert(table: string, row: object): SqlStatement {
  const entries = Object.entries(row)
  return {
    sql: `INSERT INTO ${table} (${entries.map(([k]) => k).join(', ')}) VALUES (${entries.map(() => '?').join(', ')})`,
    params: entries.map(([, v]) => v),
  }
}

/** Replace every non-key column of the row identified by `keys`. */
function updateByKey(table: string, row: object, keys: readonly string[]): SqlStatement {
  const entries = Object.entries(row)
  const sets = entries.filter(([k]) => !keys.includes(k))
  const where = keys.map((k) => [k, entries.find(([c]) => c === k)?.[1]] as const)
  return {
    sql: `UPDATE ${table} SET ${sets.map(([k]) => `${k} = ?`).join(', ')} WHERE ${where.map(([k]) => `${k} = ?`).join(' AND ')}`,
    params: [...sets.map(([, v]) => v), ...where.map(([, v]) => v)],
  }
}

export const statements = {
  insertEmployee: (e: Employee) => insert('employees', employeeToRow(e)),
  /** Rewrites the record identified by (employeeId, validFrom): closing it or replacing its fields. */
  updateEmployee: (e: Employee) => updateByKey('employees', employeeToRow(e), ['employee_id', 'valid_from']),

  insertGroup: (g: Group) => insert('groups', groupToRow(g)),
  updateGroup: (g: Group) => updateByKey('groups', groupToRow(g), ['group_id', 'valid_from']),

  /** A record closed on its own start date (replaced the same day) is deleted rather than kept empty. */
  deleteGroup: (g: Group): SqlStatement => ({
    sql: 'DELETE FROM groups WHERE group_id = ? AND valid_from = ?', params: [g.groupId, g.validFrom],
  }),

  insertPick: (p: GroupPick) => insert('group_picks', pickToRow(p)),
  deletePick: (p: GroupPick): SqlStatement => ({
    sql: 'DELETE FROM group_picks WHERE group_id = ? AND employee_id = ? AND valid_from = ?', params: [p.groupId, p.employeeId, p.validFrom],
  }),
  updatePick: (p: GroupPick) => updateByKey('group_picks', pickToRow(p), ['group_id', 'employee_id', 'valid_from']),

  /** Categories go in before policies with no default (the FK is circular); see setCategoryDefault. */
  insertCategory: (c: PolicyCategory) => insert('policy_categories', categoryToRow({ ...c, defaultPolicyId: null })),
  setCategoryDefault: (categoryKey: string, policyId: Id | null): SqlStatement => ({
    sql: 'UPDATE policy_categories SET default_policy_id = ? WHERE category_key = ?', params: [policyId, categoryKey],
  }),
  insertPolicy: (p: Policy) => insert('policies', policyToRow(p)),
  updatePolicy: (p: Policy) => updateByKey('policies', policyToRow(p), ['policy_id']),
  /** Default and required only (the label, limit and order are fixed by the setup). */
  updateCategory: (c: PolicyCategory): SqlStatement => ({
    sql: 'UPDATE policy_categories SET default_policy_id = ?, required = ? WHERE category_key = ?', params: [c.defaultPolicyId, c.required ? 1 : 0, c.categoryKey],
  }),

  insertRule: (r: Rule, categoryKey: string) => insert('rules', ruleToRow(r, categoryKey)),
  updateRule: (r: Rule, categoryKey: string) => updateByKey('rules', ruleToRow(r, categoryKey), ['rule_id']),
  /** Only drafts are ever deleted (replaced or discarded); they never have assignments. */
  deleteRule: (ruleId: Id): SqlStatement => ({ sql: 'DELETE FROM rules WHERE rule_id = ?', params: [ruleId] }),

  insertUser: (u: User) => insert('users', userToRow(u)),

  insertAssignment: (a: Assignment) => insert('assignments', assignmentToRow(a)),
  closeAssignment: (assignmentId: Id, validTo: ISODate): SqlStatement => ({
    sql: 'UPDATE assignments SET valid_to = ? WHERE assignment_id = ?', params: [validTo, assignmentId],
  }),
  deleteAssignment: (assignmentId: Id): SqlStatement => ({
    sql: 'DELETE FROM assignments WHERE assignment_id = ?', params: [assignmentId],
  }),

  insertChange: (c: ChangeLogEntry) => insert('change_log', changeToRow(c)),
}

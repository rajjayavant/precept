// Read queries. All SQL in the app lives in this folder (plus migrate.ts and migrations).
import type { Assignment, ChangeLogEntry, Dataset, Employee, ISODate, Id, Rule, User } from '@hr/core'
import type { SqlClient } from '../client'
import {
  assignmentFromRow, categoryFromRow, changeFromRow, employeeFromRow, groupFromRow, pickFromRow, policyFromRow,
  ruleFromRow, userFromRow,
  type AssignmentRow, type CategoryRow, type ChangeRow, type EmployeeRow, type GroupPickRow, type GroupRow,
  type PolicyRow, type RuleRow, type UserRow,
} from '../mappers'
import { activityQueries } from './activity'
import { jobQueries } from './jobs'

/** D1 allows at most 100 bound parameters per statement. */
const CHUNK = 90
function chunks<T>(items: readonly T[]): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += CHUNK) out.push(items.slice(i, i + CHUNK))
  return out
}
const placeholders = (n: number) => Array.from({ length: n }, () => '?').join(', ')

export type AssignmentWithPolicy = Assignment & { policyName: string }

export const TABLES = ['employees', 'groups', 'group_picks', 'policy_categories', 'policies', 'rules', 'assignments', 'change_log', 'users'] as const

export function createRepository(db: SqlClient) {
  return {
    ...jobQueries(db),
    ...activityQueries(db),
    /**
     * Every row of the six source tables as an engine Dataset. Fine at prototype scale.
     * In production: load one employee's records (plus their reports, for isManager), the
     * groups they could match, and only the rules of the categories being resolved, keyed by
     * company; cache rules/groups/policies per company version since they change rarely.
     */
    async loadDataset(): Promise<Dataset> {
      const [employees, groups, groupPicks, categories, policies, rules] = await Promise.all([
        db.all<EmployeeRow>('SELECT * FROM employees ORDER BY employee_id, valid_from'),
        db.all<GroupRow>('SELECT * FROM groups ORDER BY group_id, valid_from'),
        db.all<GroupPickRow>('SELECT * FROM group_picks ORDER BY group_id, employee_id, valid_from'),
        db.all<CategoryRow>('SELECT * FROM policy_categories ORDER BY sort_order, category_key'),
        db.all<PolicyRow>('SELECT * FROM policies ORDER BY policy_id'),
        db.all<RuleRow>('SELECT * FROM rules ORDER BY rule_key, version'),
      ])
      return {
        employees: employees.map(employeeFromRow), groups: groups.map(groupFromRow), groupPicks: groupPicks.map(pickFromRow),
        categories: categories.map(categoryFromRow), policies: policies.map(policyFromRow), rules: rules.map(ruleFromRow),
      }
    },

    async listCurrentEmployees(): Promise<Employee[]> {
      return (await db.all<EmployeeRow>('SELECT * FROM employees WHERE valid_to IS NULL ORDER BY name')).map(employeeFromRow)
    },

    /** The record of each person valid on `date`. */
    async employeesOn(date: ISODate): Promise<Employee[]> {
      return (await db.all<EmployeeRow>(
        'SELECT * FROM employees WHERE valid_from <= ? AND (valid_to IS NULL OR valid_to > ?) ORDER BY name, employee_id',
        [date, date],
      )).map(employeeFromRow)
    },

    async employeeHistory(employeeId: Id): Promise<Employee[]> {
      return (await db.all<EmployeeRow>('SELECT * FROM employees WHERE employee_id = ? ORDER BY valid_from', [employeeId])).map(employeeFromRow)
    },

    async assignmentsFor(employeeIds: readonly Id[]): Promise<Assignment[]> {
      const out: Assignment[] = []
      for (const ids of chunks(employeeIds)) {
        const rows = await db.all<AssignmentRow>(
          `SELECT * FROM assignments WHERE employee_id IN (${placeholders(ids.length)}) ORDER BY assignment_id`, ids,
        )
        out.push(...rows.map(assignmentFromRow))
      }
      return out
    },

    async assignmentHistory(employeeId: Id): Promise<AssignmentWithPolicy[]> {
      const rows = await db.all<AssignmentRow & { policy_name: string }>(
        `SELECT a.*, p.name AS policy_name FROM assignments a JOIN policies p ON p.policy_id = a.policy_id
          WHERE a.employee_id = ? ORDER BY a.valid_from DESC, a.category_key, p.name`, [employeeId],
      )
      return rows.map((r) => ({ ...assignmentFromRow(r), policyName: r.policy_name }))
    },

    /** Stored assignments open on `date`, counted per policy. */
    async assignmentCountsByPolicy(date: ISODate): Promise<Record<Id, number>> {
      const rows = await db.all<{ policy_id: string; n: number }>(
        `SELECT policy_id, COUNT(*) AS n FROM assignments
          WHERE valid_from <= ? AND (valid_to IS NULL OR valid_to > ?) GROUP BY policy_id`, [date, date],
      )
      return Object.fromEntries(rows.map((r) => [r.policy_id, r.n]))
    },

    async ruleVersions(ruleKey: Id): Promise<Rule[]> {
      return (await db.all<RuleRow>('SELECT * FROM rules WHERE rule_key = ? ORDER BY version DESC', [ruleKey])).map(ruleFromRow)
    },

    async changesFor(objectType: ChangeLogEntry['objectType'], objectId: Id): Promise<ChangeLogEntry[]> {
      return (await db.all<ChangeRow>(
        'SELECT * FROM change_log WHERE object_type = ? AND object_id = ? ORDER BY at DESC, change_id DESC', [objectType, objectId],
      )).map(changeFromRow)
    },

    async changeById(changeId: Id): Promise<ChangeLogEntry | null> {
      const row = await db.first<ChangeRow>('SELECT * FROM change_log WHERE change_id = ?', [changeId])
      return row ? changeFromRow(row) : null
    },

    /** Entries caused by a change (assignment writes, or object entries of an import). */
    async changeEffects(changeId: Id): Promise<ChangeLogEntry[]> {
      return (await db.all<ChangeRow>('SELECT * FROM change_log WHERE caused_by = ? ORDER BY change_id', [changeId])).map(changeFromRow)
    },

    async users(): Promise<User[]> {
      return (await db.all<UserRow>('SELECT * FROM users ORDER BY user_id')).map(userFromRow)
    },

    /** Row counts per table (diagnostics and tests). */
    async tableCounts(): Promise<Record<(typeof TABLES)[number], number>> {
      const counts = await Promise.all(TABLES.map(async (t) => [t, (await db.first<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))?.n ?? 0] as const))
      return Object.fromEntries(counts) as Record<(typeof TABLES)[number], number>
    },
  }
}

export type Repository = ReturnType<typeof createRepository>

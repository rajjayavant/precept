// Row <-> object for every table: snake_case <-> camelCase, JSON text <-> values, 0/1 <-> boolean.
import type {
  Assignment, ChangeLogEntry, Condition, Employee, Group, GroupPick, Policy, PolicyCategory, Rule, User,
} from '@hr/core'

export interface EmployeeRow {
  employee_id: string; valid_from: string; valid_to: string | null; name: string; email: string
  join_date: string; exit_date: string | null; status: Employee['status']; title: string; level: string
  department: string; employment_type: Employee['employmentType']; pay_type: Employee['payType']
  legal_entity: string; manager_id: string | null; work_country: string; work_state: string | null
  work_city: string | null; work_arrangement: Employee['workArrangement']; home_country: string
  home_state: string | null; custom_json: string; change_note: string | null
}
export interface GroupRow { group_id: string; valid_from: string; valid_to: string | null; name: string; description: string | null; condition_json: string | null }
export interface GroupPickRow { group_id: string; employee_id: string; mode: GroupPick['mode']; valid_from: string; valid_to: string | null; added_by: string }
export interface CategoryRow { category_key: string; label: string; limit_type: PolicyCategory['limit']; required: number; default_policy_id: string | null; sort_order: number }
export interface PolicyRow { policy_id: string; category_key: string; name: string; description: string | null; settings_json: string; active: number }
export interface RuleRow {
  rule_id: string; rule_key: string; version: number; name: string; policy_id: string; category_key: string
  condition_json: string; effect: Rule['effect']; priority: number; is_override: number; valid_from: string
  valid_to: string | null; status: Rule['status']; created_by: string; created_at: string
}
export interface AssignmentRow {
  assignment_id: string; employee_id: string; policy_id: string; category_key: string; valid_from: string
  valid_to: string | null; via: Assignment['via']; rule_id: string | null; reason: string; change_id: string
}
export interface ChangeRow {
  change_id: string; at: string; actor_id: string; object_type: ChangeLogEntry['objectType']; object_id: string
  action: ChangeLogEntry['action']; before_json: string | null; after_json: string | null; caused_by: string | null; note: string | null
}
export interface UserRow { user_id: string; name: string; role: User['role']; employee_id: string | null }

// ---- JSON helpers -----------------------------------------------------------------------

function parseJson(text: string): unknown {
  const value: unknown = JSON.parse(text)
  return value
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function parseObject(text: string, what: string): Record<string, unknown> {
  const value = parseJson(text)
  if (!isRecord(value)) throw new Error(`Stored ${what} is not a JSON object`)
  return value
}

/** Conditions are validated on write; here we only check the stored value is an object. */
function parseCondition(text: string): Condition {
  return parseObject(text, 'condition') as Condition
}

function parseCustom(text: string): Employee['custom'] {
  const out: Employee['custom'] = {}
  for (const [k, v] of Object.entries(parseObject(text, 'custom fields'))) {
    if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') out[k] = v
  }
  return out
}

const jsonOrNull = (v: unknown): string | null => (v === null || v === undefined ? null : JSON.stringify(v))
const parseOrNull = (text: string | null): unknown => (text === null ? null : parseJson(text))

// ---- employees ---------------------------------------------------------------------------

export const employeeFromRow = (r: EmployeeRow): Employee => ({
  employeeId: r.employee_id, validFrom: r.valid_from, validTo: r.valid_to, name: r.name, email: r.email,
  joinDate: r.join_date, exitDate: r.exit_date, status: r.status, title: r.title, level: r.level,
  department: r.department, employmentType: r.employment_type, payType: r.pay_type, legalEntity: r.legal_entity,
  managerId: r.manager_id, workCountry: r.work_country, workState: r.work_state, workCity: r.work_city,
  workArrangement: r.work_arrangement, homeCountry: r.home_country, homeState: r.home_state,
  custom: parseCustom(r.custom_json), changeNote: r.change_note,
})

export const employeeToRow = (e: Employee): EmployeeRow => ({
  employee_id: e.employeeId, valid_from: e.validFrom, valid_to: e.validTo, name: e.name, email: e.email,
  join_date: e.joinDate, exit_date: e.exitDate, status: e.status, title: e.title, level: e.level,
  department: e.department, employment_type: e.employmentType, pay_type: e.payType, legal_entity: e.legalEntity,
  manager_id: e.managerId, work_country: e.workCountry, work_state: e.workState, work_city: e.workCity,
  work_arrangement: e.workArrangement, home_country: e.homeCountry, home_state: e.homeState,
  custom_json: JSON.stringify(e.custom), change_note: e.changeNote,
})

// ---- groups and picks -------------------------------------------------------------------

export const groupFromRow = (r: GroupRow): Group => ({
  groupId: r.group_id, validFrom: r.valid_from, validTo: r.valid_to, name: r.name, description: r.description,
  condition: r.condition_json === null ? null : parseCondition(r.condition_json),
})
export const groupToRow = (g: Group): GroupRow => ({
  group_id: g.groupId, valid_from: g.validFrom, valid_to: g.validTo, name: g.name, description: g.description,
  condition_json: jsonOrNull(g.condition),
})

export const pickFromRow = (r: GroupPickRow): GroupPick => ({
  groupId: r.group_id, employeeId: r.employee_id, mode: r.mode, validFrom: r.valid_from, validTo: r.valid_to, addedBy: r.added_by,
})
export const pickToRow = (p: GroupPick): GroupPickRow => ({
  group_id: p.groupId, employee_id: p.employeeId, mode: p.mode, valid_from: p.validFrom, valid_to: p.validTo, added_by: p.addedBy,
})

// ---- categories and policies ------------------------------------------------------------

export const categoryFromRow = (r: CategoryRow): PolicyCategory => ({
  categoryKey: r.category_key, label: r.label, limit: r.limit_type, required: r.required === 1,
  defaultPolicyId: r.default_policy_id, sortOrder: r.sort_order,
})
export const categoryToRow = (c: PolicyCategory): CategoryRow => ({
  category_key: c.categoryKey, label: c.label, limit_type: c.limit, required: c.required ? 1 : 0,
  default_policy_id: c.defaultPolicyId, sort_order: c.sortOrder,
})

export const policyFromRow = (r: PolicyRow): Policy => ({
  policyId: r.policy_id, categoryKey: r.category_key, name: r.name, description: r.description,
  settings: parseObject(r.settings_json, 'policy settings'), active: r.active === 1,
})
export const policyToRow = (p: Policy): PolicyRow => ({
  policy_id: p.policyId, category_key: p.categoryKey, name: p.name, description: p.description,
  settings_json: JSON.stringify(p.settings), active: p.active ? 1 : 0,
})

// ---- rules -------------------------------------------------------------------------------

export const ruleFromRow = (r: RuleRow): Rule => ({
  ruleId: r.rule_id, ruleKey: r.rule_key, version: r.version, name: r.name, policyId: r.policy_id,
  condition: parseCondition(r.condition_json), effect: r.effect, priority: r.priority, isOverride: r.is_override === 1,
  validFrom: r.valid_from, validTo: r.valid_to, status: r.status, createdBy: r.created_by, createdAt: r.created_at,
})
/** category_key is denormalised onto rules for the in-effect index; pass the policy's category. */
export const ruleToRow = (r: Rule, categoryKey: string): RuleRow => ({
  rule_id: r.ruleId, rule_key: r.ruleKey, version: r.version, name: r.name, policy_id: r.policyId,
  category_key: categoryKey, condition_json: JSON.stringify(r.condition), effect: r.effect, priority: r.priority,
  is_override: r.isOverride ? 1 : 0, valid_from: r.validFrom, valid_to: r.validTo, status: r.status,
  created_by: r.createdBy, created_at: r.createdAt,
})

// ---- assignments, change log, users ------------------------------------------------------

export const assignmentFromRow = (r: AssignmentRow): Assignment => ({
  assignmentId: r.assignment_id, employeeId: r.employee_id, policyId: r.policy_id, categoryKey: r.category_key,
  validFrom: r.valid_from, validTo: r.valid_to, via: r.via, ruleId: r.rule_id, reason: r.reason, changeId: r.change_id,
})
export const assignmentToRow = (a: Assignment): AssignmentRow => ({
  assignment_id: a.assignmentId, employee_id: a.employeeId, policy_id: a.policyId, category_key: a.categoryKey,
  valid_from: a.validFrom, valid_to: a.validTo, via: a.via, rule_id: a.ruleId, reason: a.reason, change_id: a.changeId,
})

export const changeFromRow = (r: ChangeRow): ChangeLogEntry => ({
  changeId: r.change_id, at: r.at, actorId: r.actor_id, objectType: r.object_type, objectId: r.object_id,
  action: r.action, before: parseOrNull(r.before_json), after: parseOrNull(r.after_json), causedBy: r.caused_by, note: r.note,
})
export const changeToRow = (c: ChangeLogEntry): ChangeRow => ({
  change_id: c.changeId, at: c.at, actor_id: c.actorId, object_type: c.objectType, object_id: c.objectId,
  action: c.action, before_json: jsonOrNull(c.before), after_json: jsonOrNull(c.after), caused_by: c.causedBy, note: c.note,
})

export const userFromRow = (r: UserRow): User => ({ userId: r.user_id, name: r.name, role: r.role, employeeId: r.employee_id })
export const userToRow = (u: User): UserRow => ({ user_id: u.userId, name: u.name, role: u.role, employee_id: u.employeeId })

import type { Condition } from './condition'

export type ISODate = string // 'YYYY-MM-DD'
export type Id = string

export type EmployeeStatus = 'pre_hire' | 'active' | 'on_leave' | 'terminated'
export type EmploymentType = 'full_time' | 'part_time' | 'contractor'
export type PayType = 'hourly' | 'salaried'
export type WorkArrangement = 'onsite' | 'hybrid' | 'remote'

/** One dated record of a person. A change closes the current record and adds a new one. */
export interface Employee {
  employeeId: Id // same across all records of one person
  validFrom: ISODate
  validTo: ISODate | null
  name: string
  email: string
  joinDate: ISODate // DOJ
  exitDate: ISODate | null
  status: EmployeeStatus
  title: string // display only; rules use level
  level: string // one of LEVELS
  department: string
  employmentType: EmploymentType
  payType: PayType
  legalEntity: string
  managerId: Id | null
  workCountry: string // ISO-2: 'US', 'IN'
  workState: string | null // 'CA'
  workCity: string | null
  workArrangement: WorkArrangement
  homeCountry: string
  homeState: string | null
  custom: Record<string, string | number | boolean | null>
  changeNote: string | null // "Relocated to SF"
}

/** A named set of people. Members on date D = (matches condition OR picked 'include') AND NOT picked 'exclude'. */
export interface Group {
  groupId: Id
  validFrom: ISODate
  validTo: ISODate | null
  name: string
  description: string | null
  condition: Condition | null // null = hand-picked only
}

/** A hand-picked include or exclude for one person, dated. */
export interface GroupPick {
  groupId: Id
  employeeId: Id
  mode: 'include' | 'exclude'
  validFrom: ISODate
  validTo: ISODate | null
  addedBy: Id
}

export interface PolicyCategory {
  categoryKey: string // 'time_off.vacation'
  label: string
  limit: 'one' | 'many' // 'one' = at most one policy at a time; 'many' = they stack
  required: boolean // 'one' categories every active employee must have; empty ones are flagged
  defaultPolicyId: Id | null // 'one' only: given when no rule matches
  sortOrder: number
}

export interface Policy {
  policyId: Id
  categoryKey: string
  name: string
  description: string | null
  settings: Record<string, unknown> // the actionable part; the engine never reads it
  active: boolean
}

/** One version of a rule. A new version closes the previous one (sets its validTo). */
export interface Rule {
  ruleId: Id // unique per version
  ruleKey: Id // same across versions
  version: number
  name: string
  policyId: Id
  condition: Condition
  effect: 'include' | 'exclude' // exclude only allowed in 'many' categories
  priority: number // lower wins; unique within category + tier for overlapping dates
  isOverride: boolean // manual tier: beats every normal rule
  validFrom: ISODate
  validTo: ISODate | null
  status: 'draft' | 'active' // drafts are ignored by resolve, used by preview
  createdBy: Id
  createdAt: string // ISO timestamp
}

/** Stored engine output. Written only by reconcile (later task) using planAssignmentWrites. */
export interface Assignment {
  assignmentId: Id
  employeeId: Id
  policyId: Id
  categoryKey: string
  validFrom: ISODate
  validTo: ISODate | null
  via: 'rule' | 'override' | 'default'
  ruleId: Id | null
  reason: string
  changeId: Id
}

export interface ChangeLogEntry {
  changeId: Id
  at: string
  actorId: Id // User id or 'system'
  objectType: 'employee' | 'group' | 'group_pick' | 'policy' | 'rule' | 'assignment'
  objectId: Id
  action: 'created' | 'updated' | 'ended' | 'assigned' | 'unassigned'
  before: unknown | null
  after: unknown | null
  causedBy: Id | null
  note: string | null
}

export type Role = 'admin' | 'hr' | 'manager' | 'employee' | 'system'
export interface User { userId: Id; name: string; role: Role; employeeId: Id | null }

/** Everything the engine reads. The API layer builds this from the database. */
export interface Dataset {
  employees: Employee[]
  groups: Group[]
  groupPicks: GroupPick[]
  categories: PolicyCategory[]
  policies: Policy[]
  rules: Rule[]
}

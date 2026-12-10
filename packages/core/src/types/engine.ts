import type { Assignment, Employee, Group, ISODate, Id, Policy, Rule } from './domain'

export interface EmployeeFacts { employee: Employee; date: ISODate; values: Record<string, unknown> }

/** One leaf check of a condition, e.g. "Work state is CA (actual: CA)". */
export interface CheckResult { text: string; actual: unknown; passed: boolean }

export interface EvaluationResult { matched: boolean; checks: CheckResult[] }

export type RuleOutcome =
  | 'won' | 'outranked' | 'blocked' | 'blocking' | 'no_match' | 'not_in_effect'

export interface RuleCheck {
  ruleId: Id; ruleKey: Id; ruleName: string; version: number; priority: number
  isOverride: boolean; effect: 'include' | 'exclude'; policyId: Id
  matched: boolean; outcome: RuleOutcome; checks: CheckResult[]
}

export interface Explanation { summary: string; ruleChecks: RuleCheck[] }

export type AssignmentVia = 'rule' | 'override' | 'default'

export interface ResolvedPolicy {
  policyId: Id; policyName: string; categoryKey: string; categoryLabel: string
  via: AssignmentVia; ruleId: Id | null; ruleName: string | null
  explanation: Explanation
}

export interface ResolvedGroup { groupId: Id; name: string; via: 'condition' | 'picked' }

export interface ResolveResult {
  employeeId: Id
  name: string
  date: ISODate
  employed: boolean // false if no record on date, before joinDate, on/after exitDate, or terminated
  manager: { employeeId: Id; name: string } | null // from the employee record, shown as an assignment
  groups: ResolvedGroup[]
  policies: ResolvedPolicy[]
  emptyCategories: string[] // required 'one' categories with no policy
}

export type EmployeeChanges = Partial<Omit<Employee, 'employeeId' | 'validFrom' | 'validTo'>>

export type Change =
  | { type: 'employee_added'; employee: Employee }
  | { type: 'employee_updated'; employeeId: Id; changes: EmployeeChanges; effectiveFrom: ISODate }
  | { type: 'rule_saved'; rule: Rule } // new rule, or new version of an existing ruleKey
  | { type: 'rule_ended'; ruleKey: Id; effectiveFrom: ISODate }
  /** Removes the unsaved draft of a rule. Drafts are never in effect, so nobody's policies change. */
  | { type: 'rule_draft_discarded'; ruleKey: Id; effectiveFrom: ISODate }
  /** New group, or a new record of an existing groupId. A new group can start with picks (from group.validFrom). */
  /**
   * New priority order for one category and tier (overrides or normal rules), highest priority first.
   * Every rule whose priority changes gets a new version from effectiveFrom, spaced 10, 20, 30...
   */
  | { type: 'rules_reordered'; categoryKey: string; isOverride: boolean; order: Id[]; effectiveFrom: ISODate; actorId?: Id; at?: string }
  /** Create a policy or update its name, description, settings or active flag. */
  | { type: 'policy_saved'; policy: Policy; effectiveFrom: ISODate }
  /** Change a category's default policy or whether it is required. */
  | { type: 'category_updated'; categoryKey: string; defaultPolicyId: Id | null; required: boolean; effectiveFrom: ISODate }
  | { type: 'group_saved'; group: Group; include?: Id[]; exclude?: Id[]; actorId?: Id }
  | { type: 'group_picks_changed'; groupId: Id; include: Id[]; exclude: Id[]; remove: Id[]; effectiveFrom: ISODate; actorId: Id }

export interface AssignmentDiff {
  employeeId: Id; name: string; effectiveFrom: ISODate
  gained: ResolvedPolicy[]
  lost: ResolvedPolicy[]
  switched: { from: ResolvedPolicy; to: ResolvedPolicy }[] // same 'one' category, different policy
  managerChanged: { from: Id | null; to: Id | null } | null
  groupsGained: Id[]; groupsLost: Id[]
}

export interface WritePlan {
  close: { assignmentId: Id; validTo: ISODate }[]
  open: Omit<Assignment, 'assignmentId' | 'changeId'>[]
}

export interface ValidationError { field: string; message: string }

export interface TimeTrigger { date: ISODate; reason: string; employeeIds: Id[] }

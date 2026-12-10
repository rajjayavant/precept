// Response shapes of API endpoints that are not plain core types.
import type { AssignmentDiff, Assignment, ChangeLogEntry, Employee, Group, Policy, PolicyCategory, Rule } from '@hr/core'

export interface EmployeeListItem {
  employeeId: string; name: string; title: string; level: string; department: string
  workCountry: string; workState: string | null; status: Employee['status']; employed: boolean
}
export interface EmployeeDetail { record: Employee; history: Employee[] }
export type StoredAssignment = Assignment & { policyName: string }
export type CategoryView = PolicyCategory & { policies: (Policy & { assignees: number })[] }
export type RuleView = Rule & { policyName: string; conditionText: string; inEffect: boolean; matchCount: number }
export type RuleVersionView = RuleView & { createdByName: string }
export type RuleInput = Omit<Rule, 'ruleId' | 'version' | 'createdAt' | 'createdBy' | 'ruleKey'> & { ruleKey?: string }
export interface RuleCategoryView {
  categoryKey: string; label: string; limit: 'one' | 'many'; required: boolean
  defaultPolicy: Policy | null; rules: RuleView[]
}
export type GroupMode = 'condition' | 'picked' | 'both'
export interface GroupView { groupId: string; name: string; description: string | null; conditionText: string; memberCount: number; mode: GroupMode; usedBy: number }
export type GroupRecordView = Group & { conditionText: string | null }
export interface GroupPickView { employeeId: string; name: string; mode: 'include' | 'exclude'; validFrom: string; validTo: string | null; addedBy: string }
export interface GroupDetail {
  record: GroupRecordView; mode: GroupMode; history: GroupRecordView[]; picks: GroupPickView[]; memberCount: number
  usedByRules: { ruleKey: string; name: string; status: Rule['status']; policyName: string }[]
}
export interface GroupMember { employeeId: string; name: string; via: 'condition' | 'picked' }
export interface AttributeMeta { key: string; label: string; type: 'text' | 'choice' | 'number' | 'date' | 'yes_no' | 'employee'; options: string[] | null; ranked: boolean }
export interface OperatorMeta { key: string; types: AttributeMeta['type'][]; value: 'none' | 'single' | 'list'; ordered: boolean }
export interface Person { employeeId: string; name: string; employed: boolean }
export interface WriteResult {
  change: ChangeLogEntry
  diffs: AssignmentDiff[]
  writes: {
    opened: Assignment[]
    closed: { assignmentId: string; employeeId: string; policyId: string; validTo: string }[]
    removed: { assignmentId: string; employeeId: string; policyId: string }[]
  }
}
export interface ApiErrorBody { error: { code: string; message: string; details?: unknown } }
export interface NamedGroup { groupId: string; name: string }

// Activity log
export type ActivityKind = 'import' | 'daily' | 'employee' | 'rule' | 'reorder' | 'group' | 'picks' | 'policy' | 'category' | 'assignment'
export type ActivityItem = ChangeLogEntry & { effectCount: number; kind: ActivityKind; sentence: string; actorName: string }
export interface ActivityPage { entries: ActivityItem[]; nextCursor: string | null }
export interface FieldChangeView { label: string; before: string; after: string }
export interface PersonEffect { employeeId: string; name: string; summary: string; switched: { category: string; from: string; to: string }[]; gained: string[]; lost: string[]; renewed: string[] }
export interface ChangeDetail {
  entry: ActivityItem & { fields: FieldChangeView[] }
  cause: ActivityItem | null
  effects: { people: PersonEffect[]; other: ActivityItem[]; entries: { changeId: string; sentence: string }[] }
}
export interface ActivityFilter { objectType?: ChangeLogEntry['objectType']; objectId?: string; actorId?: string; employeeId?: string; from?: string; to?: string; cursor?: string; limit?: number }

// Daily job
export interface JobRun {
  jobName: string; runId: string; fromDate: string; toDate: string; startedAt: string; finishedAt: string | null
  status: 'running' | 'succeeded' | 'failed'; triggersFound: number; employeesSynced: number; error: string | null
}
export interface DailyRunResult { run: JobRun | null; skipped: boolean; changeId: string | null }

// Setup checklist
export interface SetupCheck { key: 'defaults' | 'coverage' | 'policies_used' | 'daily_update'; ok: boolean; title: string; detail: string }
export interface SetupStatus {
  date: string; ok: boolean; checks: SetupCheck[]
  categoriesWithoutDefault: { categoryKey: string; label: string }[]
  peopleMissingPolicies: { employeeId: string; name: string; categories: string[] }[]
  unusedPolicies: { policyId: string; name: string; categoryKey: string }[]
}
export type PolicyInput = Omit<Policy, 'policyId'>
export type PolicyPatch = Partial<Pick<Policy, 'name' | 'description' | 'settings' | 'active'>>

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

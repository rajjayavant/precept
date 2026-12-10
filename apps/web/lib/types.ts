// Response shapes of API endpoints that are not plain core types.
import type { AssignmentDiff, Assignment, ChangeLogEntry, Employee, Policy, PolicyCategory, Rule } from '@hr/core'

export interface EmployeeListItem {
  employeeId: string; name: string; title: string; level: string; department: string
  workCountry: string; workState: string | null; status: Employee['status']; employed: boolean
}
export interface EmployeeDetail { record: Employee; history: Employee[] }
export type StoredAssignment = Assignment & { policyName: string }
export type CategoryView = PolicyCategory & { policies: (Policy & { assignees: number })[] }
export type RuleView = Rule & { policyName: string; conditionText: string; inEffect: boolean; matchCount: number }
export interface RuleCategoryView {
  categoryKey: string; label: string; limit: 'one' | 'many'; required: boolean
  defaultPolicy: Policy | null; rules: RuleView[]
}
export interface GroupView { groupId: string; name: string; description: string | null; conditionText: string; memberCount: number }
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

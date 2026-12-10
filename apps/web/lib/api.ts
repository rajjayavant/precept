// Typed HTTP client for the API. Used by server components and client forms alike.
import type { AssignmentDiff, Change, ChangeLogEntry, Employee, EmployeeChanges, Explanation, Group, ResolveResult, Rule } from '@hr/core'
import type {
  ApiErrorBody, AttributeMeta, CategoryView, EmployeeDetail, EmployeeListItem, GroupDetail, GroupMember, GroupView, OperatorMeta, Person,
  ActivityFilter, ActivityPage, PolicyInput, PolicyPatch, SetupStatus, ChangeDetail, DailyRunResult, JobRun, RuleCategoryView, RuleInput, RuleVersionView, StoredAssignment, WriteResult,
} from './types'

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787'

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly details?: unknown) {
    super(message)
  }
}

const isErrorBody = (v: unknown): v is ApiErrorBody =>
  typeof v === 'object' && v !== null && 'error' in v && typeof (v as { error: unknown }).error === 'object'

async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: init?.method ?? 'GET',
    headers: init?.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: 'no-store',
  })
  const body: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    if (isErrorBody(body)) throw new ApiError(res.status, body.error.code, body.error.message, body.error.details)
    throw new ApiError(res.status, 'http_error', `Request failed (${res.status})`)
  }
  return body as T
}

const q = (date?: string) => (date ? `?date=${encodeURIComponent(date)}` : '')
const enc = encodeURIComponent

export const api = {
  health: () => request<{ ok: true; today: string }>('/health'),
  employees: (date?: string) => request<EmployeeListItem[]>(`/employees${q(date)}`),
  employee: (id: string, date?: string) => request<EmployeeDetail>(`/employees/${enc(id)}${q(date)}`),
  policies: (id: string, date?: string) => request<ResolveResult>(`/employees/${enc(id)}/policies${q(date)}`),
  explain: (id: string, policyId: string, date?: string) => request<Explanation>(`/employees/${enc(id)}/policies/${enc(policyId)}/explain${q(date)}`),
  assignments: (id: string) => request<StoredAssignment[]>(`/employees/${enc(id)}/assignments`),
  changes: (f: ActivityFilter = {}) => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString()
    return request<ActivityPage>(`/changes${q ? `?${q}` : ''}`)
  },
  change: (changeId: string) => request<ChangeDetail>(`/changes/${enc(changeId)}`),
  users: () => request<{ userId: string; name: string; role: string }[]>('/meta/users'),
  createPolicy: (policy: PolicyInput) => request<WriteResult>('/policies', { method: 'POST', body: { policy } }),
  updatePolicy: (policyId: string, patch: PolicyPatch) => request<WriteResult>(`/policies/${enc(policyId)}`, { method: 'PATCH', body: patch }),
  updateCategory: (categoryKey: string, patch: { defaultPolicyId: string | null; required: boolean }) =>
    request<WriteResult>(`/categories/${enc(categoryKey)}`, { method: 'PATCH', body: patch }),
  setupStatus: () => request<SetupStatus>('/setup/status'),
  jobRuns: () => request<JobRun[]>('/jobs/daily'),
  runDailyJob: () => request<DailyRunResult>('/jobs/daily/run', { method: 'POST', body: {} }),
  categories: () => request<CategoryView[]>('/categories'),
  rules: () => request<RuleCategoryView[]>('/rules'),
  ruleVersions: (ruleKey: string) => request<RuleVersionView[]>(`/rules/${enc(ruleKey)}`),
  groups: (date?: string) => request<GroupView[]>(`/groups${q(date)}`),
  group: (id: string, date?: string) => request<GroupDetail>(`/groups/${enc(id)}${q(date)}`),
  groupMembers: (id: string, date?: string) => request<GroupMember[]>(`/groups/${enc(id)}/members${q(date)}`),
  attributes: () => request<AttributeMeta[]>('/meta/attributes'),
  operators: () => request<OperatorMeta[]>('/meta/operators'),
  people: () => request<Person[]>('/meta/people'),

  preview: (change: Change) => request<AssignmentDiff[]>('/preview', { method: 'POST', body: { change } }),
  addEmployee: (employee: Employee) => request<WriteResult>('/employees', { method: 'POST', body: { employee } }),
  updateEmployee: (id: string, changes: EmployeeChanges, effectiveFrom: string) =>
    request<WriteResult>(`/employees/${enc(id)}`, { method: 'PATCH', body: { changes, effectiveFrom } }),
  /** Without groupId: creates a new group (with optional picks). With one: a new record from group.validFrom. */
  saveGroup: (group: Omit<Group, 'groupId'> & { groupId?: string }, picks: { include?: string[]; exclude?: string[] } = {}) =>
    request<WriteResult>('/groups', { method: 'POST', body: { group, ...picks } }),
  changePicks: (groupId: string, picks: { include?: string[]; exclude?: string[]; remove?: string[]; effectiveFrom: string }) =>
    request<WriteResult>(`/groups/${enc(groupId)}/picks`, { method: 'POST', body: picks }),
  /** Without ruleKey: a new rule. With one: the next version of it. */
  saveRule: (rule: RuleInput) => request<WriteResult>('/rules', { method: 'POST', body: { rule } }),
  endRule: (ruleKey: string, effectiveFrom: string) => request<WriteResult>(`/rules/${enc(ruleKey)}/end`, { method: 'POST', body: { effectiveFrom } }),
  reorderRules: (body: { categoryKey: string; isOverride: boolean; order: string[]; effectiveFrom: string }) =>
    request<WriteResult>('/rules/reorder', { method: 'POST', body }),
  discardDraft: (ruleKey: string) => request<WriteResult>(`/rules/${enc(ruleKey)}/discard-draft`, { method: 'POST', body: {} }),
}

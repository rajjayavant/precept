// Policy and category changes: apply them, and find who they can affect.
// Policies and categories are not dated, so a change applies to every date; stored assignments
// are reconciled from the change's effective date (the API layer's job).
import type { Dataset, ISODate, Id } from '../types/domain'
import type { Change } from '../types/engine'
import { resolve, resolveAll } from './resolve'

type PolicySaved = Extract<Change, { type: 'policy_saved' }>
type CategoryUpdated = Extract<Change, { type: 'category_updated' }>

export function applyPolicySaved(data: Dataset, { policy }: PolicySaved): Dataset {
  const exists = data.policies.some((p) => p.policyId === policy.policyId)
  return { ...data, policies: exists ? data.policies.map((p) => (p.policyId === policy.policyId ? policy : p)) : [...data.policies, policy] }
}

export function applyCategoryUpdated(data: Dataset, c: CategoryUpdated): Dataset {
  return {
    ...data,
    categories: data.categories.map((cat) => (cat.categoryKey === c.categoryKey ? { ...cat, defaultPolicyId: c.defaultPolicyId, required: c.required } : cat)),
  }
}

/** Employees whose policies in `categoryKey` differ between the two datasets on `date`. */
function changedInCategory(before: Dataset, after: Dataset, categoryKey: string, date: ISODate): Id[] {
  const was = resolveAll(before, date)
  const ids = was.map((r) => r.employeeId)
  const now = new Map(resolve(after, ids, date).map((r) => [r.employeeId, r]))
  const key = (r: (typeof was)[number] | undefined) => JSON.stringify(
    (r?.policies ?? []).filter((p) => p.categoryKey === categoryKey).map((p) => [p.policyId, p.via, p.ruleId]),
  )
  return was.filter((r) => key(r) !== key(now.get(r.employeeId))).map((r) => r.employeeId)
}

export function policyImpact(before: Dataset, after: Dataset, change: PolicySaved, date: ISODate): Id[] {
  const old = before.policies.find((p) => p.policyId === change.policy.policyId)
  // Name, description and settings don't change who holds what.
  if (old && old.active === change.policy.active && old.categoryKey === change.policy.categoryKey) return []
  if (!old && !change.policy.active) return []
  const categories = [...new Set([old?.categoryKey, change.policy.categoryKey].filter((k): k is string => !!k))]
  return [...new Set(categories.flatMap((k) => changedInCategory(before, after, k, date)))].sort()
}

export function categoryImpact(before: Dataset, after: Dataset, change: CategoryUpdated, date: ISODate): Id[] {
  return changedInCategory(before, after, change.categoryKey, date)
}

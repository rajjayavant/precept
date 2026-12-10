// Validation for policy and category changes.
import type { Dataset, Policy } from '../types/domain'
import type { Change, ValidationError } from '../types/engine'

type CategoryUpdated = Extract<Change, { type: 'category_updated' }>

export function validatePolicy(data: Dataset, policy: Policy): ValidationError[] {
  const errors: ValidationError[] = []
  const category = data.categories.find((c) => c.categoryKey === policy.categoryKey)
  if (!category) errors.push({ field: 'categoryKey', message: `Category "${policy.categoryKey}" does not exist` })
  if (!policy.name.trim()) errors.push({ field: 'name', message: 'Give the policy a name' })
  const old = data.policies.find((p) => p.policyId === policy.policyId)
  if (old && old.categoryKey !== policy.categoryKey) errors.push({ field: 'categoryKey', message: 'A policy cannot move to another category; create a new policy instead' })
  const defaultOf = data.categories.find((c) => c.defaultPolicyId === policy.policyId)
  if (!policy.active && defaultOf) {
    errors.push({ field: 'active', message: `${policy.name} is the default ${defaultOf.label} policy. Choose a different default first, then turn it off.` })
  }
  return errors
}

export function validateCategoryUpdate(data: Dataset, change: CategoryUpdated): ValidationError[] {
  const category = data.categories.find((c) => c.categoryKey === change.categoryKey)
  if (!category) return [{ field: 'categoryKey', message: `Category "${change.categoryKey}" does not exist` }]
  const errors: ValidationError[] = []
  if (category.limit === 'many') {
    if (change.defaultPolicyId) errors.push({ field: 'defaultPolicyId', message: `${category.label} can have many policies, so it can't have a default` })
    if (change.required) errors.push({ field: 'required', message: `${category.label} can have many policies, so it can't be required` })
  }
  if (change.defaultPolicyId) {
    const policy = data.policies.find((p) => p.policyId === change.defaultPolicyId)
    if (!policy) errors.push({ field: 'defaultPolicyId', message: `Policy "${change.defaultPolicyId}" does not exist` })
    else if (policy.categoryKey !== category.categoryKey) errors.push({ field: 'defaultPolicyId', message: `${policy.name} is not a ${category.label} policy` })
    else if (!policy.active) errors.push({ field: 'defaultPolicyId', message: `${policy.name} is turned off; turn it on before making it the default` })
  }
  return errors
}

import type { Dataset, Rule } from '../types/domain'
import type { ValidationError } from '../types/engine'
import { isISODate, rangesOverlap } from '../lib/dates'
import { usesEmployeeIn } from '../engine/conditions'
import { findCategory, findPolicy } from '../engine/records'
import { validateCondition } from './condition'

/** Everything wrong with a rule before it is saved. An empty list means it can be saved. */
export function validateRule(data: Dataset, rule: Rule): ValidationError[] {
  const errors: ValidationError[] = []
  const add = (field: string, message: string) => errors.push({ field, message })

  if (!rule.name.trim()) add('name', 'Give the rule a name')
  const policy = findPolicy(data, rule.policyId)
  if (!policy) add('policyId', `Policy "${rule.policyId}" does not exist`)
  else if (!policy.active) add('policyId', `Policy "${policy.name}" is inactive`)
  const category = policy && findCategory(data, policy.categoryKey)
  if (policy && !category) add('policyId', `Policy "${policy.name}" has unknown category "${policy.categoryKey}"`)

  errors.push(...validateCondition(data, rule.condition, 'condition'))

  if (category?.limit === 'one' && rule.effect === 'exclude') {
    add('effect', `"${category.label}" allows one policy at a time, so its rules can only include, not exclude`)
  }
  if (!isISODate(rule.validFrom)) add('validFrom', 'Start date must be YYYY-MM-DD')
  if (rule.validTo !== null && (!isISODate(rule.validTo) || rule.validTo <= rule.validFrom)) {
    add('validTo', 'End date must be a YYYY-MM-DD date after the start date')
  }
  if (!Number.isFinite(rule.priority)) add('priority', 'Priority must be a number')

  if (category) {
    const clash = data.rules.find((other) =>
      other.status === 'active' &&
      other.ruleKey !== rule.ruleKey &&
      other.isOverride === rule.isOverride &&
      other.priority === rule.priority &&
      findPolicy(data, other.policyId)?.categoryKey === category.categoryKey &&
      rangesOverlap(other.validFrom, other.validTo, rule.validFrom, rule.validTo),
    )
    if (clash) {
      const tier = rule.isOverride ? 'overrides' : 'rules'
      add('priority', `Priority ${rule.priority} is already used by "${clash.name}" among ${category.label} ${tier} on overlapping dates`)
    }
  }

  if (rule.isOverride && !usesEmployeeIn(rule.condition)) {
    add('condition', 'A manual override must name the employees it applies to (employeeIn)')
  }
  return errors
}

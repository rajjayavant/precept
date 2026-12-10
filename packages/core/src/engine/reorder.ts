// Reordering the rules of one category and tier: new versions with priorities 10, 20, 30...
import type { Dataset, ISODate, Id, Rule } from '../types/domain'
import type { Change, ValidationError } from '../types/engine'
import { isOnDate } from '../lib/dates'
import { findPolicy } from './records'
import { ruleVersionId } from './rule-ids'

type Reorder = Extract<Change, { type: 'rules_reordered' }>

/** Active rule versions of the category and tier in effect on `date`, one per ruleKey. */
export function tierRules(data: Dataset, categoryKey: string, isOverride: boolean, date: ISODate): Rule[] {
  return data.rules.filter((r) =>
    r.status === 'active' && r.isOverride === isOverride && isOnDate(r.validFrom, r.validTo, date) &&
    findPolicy(data, r.policyId)?.categoryKey === categoryKey)
}

export const priorityAt = (index: number) => (index + 1) * 10

export function applyReorder(data: Dataset, change: Reorder): Dataset {
  const date = change.effectiveFrom
  const current = new Map(tierRules(data, change.categoryKey, change.isOverride, date).map((r) => [r.ruleKey, r]))
  let rules = [...data.rules]
  change.order.forEach((ruleKey, i) => {
    const rule = current.get(ruleKey)
    const priority = priorityAt(i)
    if (!rule || rule.priority === priority) return
    if (rule.validFrom === date) {
      // Starts today: change it in place rather than leave a zero-length version.
      rules = rules.map((r) => (r === rule ? { ...r, priority } : r))
      return
    }
    const version = Math.max(...data.rules.filter((r) => r.ruleKey === ruleKey).map((r) => r.version)) + 1
    const next: Rule = {
      ...rule, ruleId: ruleVersionId(ruleKey, version), version, priority, validFrom: date, validTo: rule.validTo,
      createdBy: change.actorId ?? 'system', createdAt: change.at ?? `${date}T00:00:00.000Z`,
    }
    rules = [...rules.map((r) => (r === rule ? { ...r, validTo: date } : r)), next]
  })
  return { ...data, rules }
}

/** The order must name every active rule of that category and tier exactly once. */
export function validateReorder(data: Dataset, change: Reorder): ValidationError[] {
  const errors: ValidationError[] = []
  const add = (message: string) => errors.push({ field: 'order', message })
  const category = data.categories.find((c) => c.categoryKey === change.categoryKey)
  if (!category) return [{ field: 'categoryKey', message: `Category "${change.categoryKey}" does not exist` }]
  const tier = change.isOverride ? 'manual overrides' : 'rules'
  const expected = tierRules(data, change.categoryKey, change.isOverride, change.effectiveFrom)
  const keys = new Set(expected.map((r) => r.ruleKey))
  const seen = new Set<Id>()
  for (const key of change.order) {
    if (seen.has(key)) add(`"${key}" appears more than once`)
    seen.add(key)
    if (!keys.has(key)) add(`"${key}" is not one of the active ${category.label} ${tier} on ${change.effectiveFrom}`)
  }
  for (const r of expected) if (!seen.has(r.ruleKey)) add(`"${r.name}" is missing from the new order`)
  return errors
}

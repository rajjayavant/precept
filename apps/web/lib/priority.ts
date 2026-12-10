import type { RuleCategoryView } from './types'

/**
 * The default priority for a new rule: the lowest free number on the 10, 20, 30… scale among the
 * active rules of one category and tier (overrides and normal rules rank separately). Drafts don't
 * count, as on the server. One pass builds a Set of taken numbers, then the walk up stops at the
 * first gap: at most n + 1 lookups, so O(n) for n rules in the category.
 */
export function lowestFreePriority(
  rules: RuleCategoryView[], categoryKey: string, isOverride: boolean, ignoreRuleKey?: string, step = 10,
): number {
  const taken = new Set<number>()
  for (const r of rules.find((c) => c.categoryKey === categoryKey)?.rules ?? []) {
    if (r.status === 'active' && r.isOverride === isOverride && r.ruleKey !== ignoreRuleKey) taken.add(r.priority)
  }
  let priority = step
  while (taken.has(priority)) priority += step
  return priority
}

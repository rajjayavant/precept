import { describe, expect, test } from 'bun:test'
import { lowestFreePriority } from './priority'
import type { RuleCategoryView, RuleView } from './types'

const rule = (ruleKey: string, priority: number, extra: Partial<RuleView> = {}) => ({ ruleKey, priority, isOverride: false, status: 'active', ...extra }) as RuleView
const cats = (rules: RuleView[]): RuleCategoryView[] => [{ categoryKey: 'vac', label: 'Vacation', limit: 'one', required: true, defaultPolicy: null, rules }]

describe('lowestFreePriority', () => {
  test('starts at 10 in an empty category', () => expect(lowestFreePriority(cats([]), 'vac', false)).toBe(10))
  test('takes the first gap', () => expect(lowestFreePriority(cats([rule('a', 10), rule('b', 30)]), 'vac', false)).toBe(20))
  test('goes after the last when there is no gap', () => expect(lowestFreePriority(cats([rule('a', 20), rule('b', 10)]), 'vac', false)).toBe(30))
  test('ignores drafts, the other tier and the rule being edited', () => {
    const rules = cats([rule('a', 10, { status: 'draft' }), rule('b', 20, { isOverride: true }), rule('c', 30)])
    expect(lowestFreePriority(rules, 'vac', false)).toBe(10)
    expect(lowestFreePriority(rules, 'vac', true)).toBe(10)
    expect(lowestFreePriority(cats([rule('a', 10)]), 'vac', false, 'a')).toBe(10)
  })
})

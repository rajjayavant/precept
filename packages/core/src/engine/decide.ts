// The conflict-resolution core: which rule (if any) decides a 'one' category or a 'many' policy.
import type { Dataset, ISODate, Id, PolicyCategory, Rule } from '../types/domain'
import type { AssignmentVia, CheckResult, RuleCheck, RuleOutcome } from '../types/engine'
import { isOnDate } from '../lib/dates'
import { byKey, sortedBy } from '../lib/sort'
import type { Scope } from './groups'
import { findPolicy } from './records'

export interface RuleSlot { rule: Rule; inEffect: boolean }
export interface EvaluatedRule extends RuleSlot { matched: boolean; checks: CheckResult[] }

/** Strongest first: override exclude, override include, normal exclude, normal include. */
export function tierRank(rule: Pick<Rule, 'isOverride' | 'effect'>): number {
  return (rule.isOverride ? 0 : 2) + (rule.effect === 'exclude' ? 0 : 1)
}

const slotOrder = [
  byKey<RuleSlot>((s) => tierRank(s.rule)),
  byKey<RuleSlot>((s) => s.rule.priority),
  byKey<RuleSlot>((s) => s.rule.ruleId),
]

/**
 * Rules grouped by category, one slot per ruleKey: the active version in effect on `date`
 * (with an active policy), or else the nearest version, marked not in effect so explanations
 * can still mention it. Drafts are ignored.
 */
export function buildRuleIndex(data: Dataset, date: ISODate): Map<string, RuleSlot[]> {
  const versionsByKey = new Map<Id, Rule[]>()
  for (const r of data.rules) {
    if (r.status !== 'active') continue
    versionsByKey.set(r.ruleKey, [...(versionsByKey.get(r.ruleKey) ?? []), r])
  }
  const index = new Map<string, RuleSlot[]>()
  for (const unsorted of versionsByKey.values()) {
    const versions = sortedBy(unsorted, byKey((r) => r.validFrom), byKey((r) => r.ruleId))
    const live = versions
      .filter((v) => isOnDate(v.validFrom, v.validTo, date) && findPolicy(data, v.policyId)?.active === true)
      .at(-1)
    const rule = live ?? versions.filter((v) => v.validFrom <= date).at(-1) ?? versions[0]
    const policy = rule && findPolicy(data, rule.policyId)
    if (!rule || !policy) continue
    index.set(policy.categoryKey, [...(index.get(policy.categoryKey) ?? []), { rule, inEffect: live !== undefined }])
  }
  for (const [key, slots] of index) index.set(key, sortedBy(slots, ...slotOrder))
  return index
}

export function evaluateSlots(scope: Scope, employeeId: Id, slots: readonly RuleSlot[]): EvaluatedRule[] {
  return slots.map((s) =>
    s.inEffect ? { ...s, ...scope.evaluate(s.rule.condition, employeeId) } : { ...s, matched: false, checks: [] },
  )
}

export interface OneDecision {
  rules: EvaluatedRule[] // include rules of the category, strongest first
  winner: EvaluatedRule | null
  policyId: Id | null
  via: AssignmentVia | null
  outcomes: Map<Id, RuleOutcome>
}

/** 'one' category: first matching override, else first matching rule, else the default. */
export function decideOne(category: PolicyCategory, evaluated: readonly EvaluatedRule[], data: Dataset): OneDecision {
  // Exclude rules are invalid in 'one' categories (validation rejects them); ignore any that slip in.
  const rules = evaluated.filter((r) => r.rule.effect === 'include')
  const winner = rules.find((r) => r.inEffect && r.matched) ?? null
  const outcomes = new Map<Id, RuleOutcome>()
  for (const r of rules) {
    outcomes.set(r.rule.ruleId, !r.inEffect ? 'not_in_effect' : !r.matched ? 'no_match' : r === winner ? 'won' : 'outranked')
  }
  if (winner) {
    return { rules, winner, policyId: winner.rule.policyId, via: winner.rule.isOverride ? 'override' : 'rule', outcomes }
  }
  const fallback = category.defaultPolicyId
  const usable = fallback !== null && findPolicy(data, fallback)?.active === true
  return { rules, winner: null, policyId: usable ? fallback : null, via: usable ? 'default' : null, outcomes }
}

export interface ManyDecision {
  policyId: Id
  rules: EvaluatedRule[] // rules for this policy, strongest first
  decider: EvaluatedRule | null
  given: boolean
  outcomes: Map<Id, RuleOutcome>
}

/** 'many' category, one policy: the strongest matching tier decides (exclude beats include within a tier level). */
export function decideMany(policyId: Id, evaluated: readonly EvaluatedRule[]): ManyDecision {
  const rules = evaluated.filter((r) => r.rule.policyId === policyId)
  const decider = rules.find((r) => r.inEffect && r.matched) ?? null
  const given = decider?.rule.effect === 'include'
  const outcomes = new Map<Id, RuleOutcome>()
  for (const r of rules) {
    let outcome: RuleOutcome
    if (!r.inEffect) outcome = 'not_in_effect'
    else if (!r.matched) outcome = 'no_match'
    else if (given) outcome = r === decider ? 'won' : 'outranked'
    else outcome = r.rule.effect === 'exclude' ? 'blocking' : 'blocked'
    outcomes.set(r.rule.ruleId, outcome)
  }
  return { policyId, rules, decider, given, outcomes }
}

export function toRuleChecks(rules: readonly EvaluatedRule[], outcomes: ReadonlyMap<Id, RuleOutcome>): RuleCheck[] {
  return rules.map(({ rule, matched, checks }) => ({
    ruleId: rule.ruleId, ruleKey: rule.ruleKey, ruleName: rule.name, version: rule.version,
    priority: rule.priority, isOverride: rule.isOverride, effect: rule.effect, policyId: rule.policyId,
    matched, outcome: outcomes.get(rule.ruleId) ?? 'no_match', checks,
  }))
}

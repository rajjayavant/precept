// One readable sentence per decision, for admins and employees ("why do I have this?").
import type { ISODate, Id, Rule } from '../types/domain'
import type { Explanation, RuleOutcome } from '../types/engine'
import type { EvaluatedRule, ManyDecision, OneDecision } from './decide'
import { toRuleChecks } from './decide'

export interface SummaryContext {
  policyName: (policyId: Id) => string
  policyActive: (policyId: Id) => boolean
  defaultPolicyId: Id | null
}

export function ruleRef(r: Rule): string {
  return r.isOverride ? `manual override "${r.name}"` : `rule "${r.name}" (v${r.version}, priority ${r.priority})`
}

const shortRef = (r: Rule) => `"${r.name}" (${r.isOverride ? 'override, ' : ''}priority ${r.priority})`

function withOutcome(rules: readonly EvaluatedRule[], outcomes: ReadonlyMap<Id, RuleOutcome>, outcome: RuleOutcome) {
  return rules.filter((r) => outcomes.get(r.rule.ruleId) === outcome)
}

function alsoMatched(rules: readonly EvaluatedRule[], outcomes: ReadonlyMap<Id, RuleOutcome>): string {
  const others = withOutcome(rules, outcomes, 'outranked')
  return others.length ? ` Also matched: ${others.map((o) => shortRef(o.rule)).join(', ')}, outranked.` : ''
}

export function explainOne(d: OneDecision, policyId: Id, ctx: SummaryContext): Explanation {
  const ruleChecks = toRuleChecks(d.rules, d.outcomes)
  const name = ctx.policyName(policyId)
  if (d.policyId === policyId) {
    const summary = d.winner
      ? `${name}, from ${ruleRef(d.winner.rule)}.${alsoMatched(d.rules, d.outcomes)}`
      : `${name}, the category default. No rule matched.`
    return { summary, ruleChecks }
  }
  return { summary: `Not given: ${name}. ${whyNotOne(d, policyId, ctx)}`, ruleChecks }
}

function whyNotOne(d: OneDecision, policyId: Id, ctx: SummaryContext): string {
  if (!ctx.policyActive(policyId)) return 'The policy is inactive.'
  if (d.policyId === null) return 'No rule for it matched, and the category has no default.'
  const other = ctx.policyName(d.policyId)
  const applies = d.winner ? `${other} applies from ${ruleRef(d.winner.rule)}` : `the category default ${other} applies`
  const lost = withOutcome(d.rules, d.outcomes, 'outranked').filter((r) => r.rule.policyId === policyId)
  if (lost.length) {
    const names = lost.map((r) => `"${r.rule.name}"`).join(', ')
    return `Its ${lost.length === 1 ? 'rule' : 'rules'} ${names} matched but ${lost.length === 1 ? 'was' : 'were'} outranked: ${applies}.`
  }
  if (policyId === ctx.defaultPolicyId) return `It is the category default, but ${applies}.`
  return `No rule for it matched; ${applies}.`
}

export function explainMany(d: ManyDecision, ctx: SummaryContext): Explanation {
  const ruleChecks = toRuleChecks(d.rules, d.outcomes)
  const name = ctx.policyName(d.policyId)
  if (d.given && d.decider) {
    return { summary: `${name}, from ${ruleRef(d.decider.rule)}.${alsoMatched(d.rules, d.outcomes)}`, ruleChecks }
  }
  let why: string
  if (!ctx.policyActive(d.policyId)) why = 'The policy is inactive.'
  else if (d.decider) {
    const blocked = withOutcome(d.rules, d.outcomes, 'blocked').map((r) => `"${r.rule.name}"`)
    why = `Blocked by ${ruleRef(d.decider.rule)}${blocked.length ? `, which outranks ${blocked.join(', ')}` : ''}.`
  } else if (d.rules.length === 0) why = 'No rule gives this policy.'
  else why = 'No rule for it matched.'
  return { summary: `Not given: ${name}. ${why}`, ruleChecks }
}

export function notEmployed(policyName: string, employeeName: string, date: ISODate): Explanation {
  return { summary: `Not given: ${policyName}. ${employeeName} is not employed on ${date}.`, ruleChecks: [] }
}

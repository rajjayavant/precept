// Evaluating a condition tree for one employee, recording a readable check per leaf.
import type { AttributeCondition, Condition } from '../types/condition'
import type { Id } from '../types/domain'
import type { CheckResult, EvaluationResult } from '../types/engine'
import { attributeDefinition } from '../config/attributes'
import { formatValue, operatorDefinition } from '../config/operators'
import { uniqueSorted } from '../lib/sort'

/** What the evaluator needs to know about the employee being tested. */
export interface ConditionEnv {
  employeeId: Id
  values: Readonly<Record<string, unknown>>
  isMember: (groupId: Id) => boolean
  groupName: (groupId: Id) => string
  employeeName: (employeeId: Id) => string
}

export const isAll = (c: Condition): c is { all: Condition[] } => 'all' in c
export const isAny = (c: Condition): c is { any: Condition[] } => 'any' in c
export const isNot = (c: Condition): c is { not: Condition } => 'not' in c
export const isInGroup = (c: Condition): c is { inGroup: Id } => 'inGroup' in c
export const isEmployeeIn = (c: Condition): c is { employeeIn: Id[] } => 'employeeIn' in c
export const isAttribute = (c: Condition): c is AttributeCondition => 'attribute' in c

const check = (text: string, actual: unknown, passed: boolean): CheckResult => ({ text, actual, passed })

export function evaluateCondition(condition: Condition, env: ConditionEnv): EvaluationResult {
  if (isAll(condition)) {
    if (condition.all.length === 0) return { matched: true, checks: [check('Everyone', null, true)] }
    const parts = condition.all.map((c) => evaluateCondition(c, env))
    return { matched: parts.every((p) => p.matched), checks: parts.flatMap((p) => p.checks) }
  }
  if (isAny(condition)) {
    if (condition.any.length === 0) return { matched: false, checks: [check('No one (empty "any of")', null, false)] }
    const parts = condition.any.map((c) => evaluateCondition(c, env))
    return { matched: parts.some((p) => p.matched), checks: parts.flatMap((p) => p.checks) }
  }
  if (isNot(condition)) {
    // Each leaf is shown negated so "passed" reads as "this part of the NOT held".
    const inner = evaluateCondition(condition.not, env)
    return {
      matched: !inner.matched,
      checks: inner.checks.map((c) => check(`Not: ${c.text}`, c.actual, !c.passed)),
    }
  }
  if (isInGroup(condition)) {
    const member = env.isMember(condition.inGroup)
    return { matched: member, checks: [check(`In group "${env.groupName(condition.inGroup)}" (actual: ${member ? 'member' : 'not a member'})`, member, member)] }
  }
  if (isEmployeeIn(condition)) {
    const ids = Array.isArray(condition.employeeIn) ? condition.employeeIn : []
    const passed = ids.includes(env.employeeId)
    const names = ids.map(env.employeeName).join(', ')
    return { matched: passed, checks: [check(`Employee is one of: ${names} (actual: ${env.employeeName(env.employeeId)})`, env.employeeId, passed)] }
  }
  if (isAttribute(condition)) return evaluateAttribute(condition, env)
  return { matched: false, checks: [check('Unrecognised condition', null, false)] }
}

function evaluateAttribute(leaf: AttributeCondition, env: ConditionEnv): EvaluationResult {
  const def = attributeDefinition(leaf.attribute)
  const op = operatorDefinition(leaf.operator)
  if (!def) return { matched: false, checks: [check(`Unknown attribute "${leaf.attribute}"`, null, false)] }
  if (!op) return { matched: false, checks: [check(`Unknown operator "${leaf.operator}"`, null, false)] }
  const actual = Object.prototype.hasOwnProperty.call(env.values, def.key) ? env.values[def.key] ?? null : null
  const passed = op.evaluate(actual, leaf.value, def)
  // Employee ids read better as names.
  const show = (v: unknown): unknown =>
    def.type !== 'employee' ? v : Array.isArray(v) ? v.map(show) : typeof v === 'string' ? env.employeeName(v) : v
  const text = `${op.describe(def.label, show(leaf.value), def.type)} (actual: ${formatValue(show(actual))})`
  return { matched: passed, checks: [check(text, actual, passed)] }
}

/** Every leaf of a condition, depth first. */
export function conditionLeaves(condition: Condition): Condition[] {
  if (isAll(condition)) return condition.all.flatMap(conditionLeaves)
  if (isAny(condition)) return condition.any.flatMap(conditionLeaves)
  if (isNot(condition)) return conditionLeaves(condition.not)
  return [condition]
}

/** Group ids referenced by `inGroup`, sorted. */
export function conditionGroupRefs(condition: Condition | null): Id[] {
  if (!condition) return []
  return uniqueSorted(conditionLeaves(condition).filter(isInGroup).map((c) => c.inGroup))
}

/** True if the condition hand-picks people with `employeeIn` anywhere. */
export function usesEmployeeIn(condition: Condition): boolean {
  return conditionLeaves(condition).some(isEmployeeIn)
}

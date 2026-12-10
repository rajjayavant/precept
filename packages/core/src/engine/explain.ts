// explain: why an employee does or does not have one policy on one date.
import type { Dataset, ISODate, Id } from '../types/domain'
import type { Explanation } from '../types/engine'
import { buildRuleIndex, decideMany, decideOne, evaluateSlots } from './decide'
import { createScope } from './groups'
import { employeeName, findCategory, findPolicy } from './records'
import { summaryContext } from './resolve'
import { explainMany, explainOne, notEmployed } from './summary'

export function explain(data: Dataset, employeeId: Id, policyId: Id, date: ISODate): Explanation {
  const policy = findPolicy(data, policyId)
  if (!policy) throw new Error(`Unknown policy "${policyId}"`)
  const category = findCategory(data, policy.categoryKey)
  if (!category) throw new Error(`Policy "${policyId}" has unknown category "${policy.categoryKey}"`)

  const scope = createScope(data, date)
  if (!scope.employed(employeeId)) return notEmployed(policy.name, employeeName(data, employeeId, date), date)

  const slots = buildRuleIndex(data, date).get(category.categoryKey) ?? []
  const evaluated = evaluateSlots(scope, employeeId, slots)
  const ctx = summaryContext(data, category)
  return category.limit === 'one'
    ? explainOne(decideOne(category, evaluated, data), policyId, ctx)
    : explainMany(decideMany(policyId, evaluated), ctx)
}

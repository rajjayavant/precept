// resolve: every policy an employee has on a date, with the reason for each.
import type { Dataset, ISODate, Id, PolicyCategory } from '../types/domain'
import type { ResolvedPolicy, ResolveResult } from '../types/engine'
import { byKey, sortedBy, uniqueSorted } from '../lib/sort'
import { buildRuleIndex, decideMany, decideOne, evaluateSlots, type RuleSlot } from './decide'
import { createScope, type Scope } from './groups'
import { allEmployeeIds, displayRecord, employeeName, findPolicy, sortedCategories } from './records'
import { explainMany, explainOne, type SummaryContext } from './summary'

export function summaryContext(data: Dataset, category: PolicyCategory): SummaryContext {
  return {
    policyName: (id) => findPolicy(data, id)?.name ?? id,
    policyActive: (id) => findPolicy(data, id)?.active === true,
    defaultPolicyId: category.defaultPolicyId,
  }
}

/** Resolve the given employees on `date`. Results follow the sorted, de-duplicated ids. */
export function resolve(data: Dataset, employeeIds: readonly Id[], date: ISODate): ResolveResult[] {
  const scope = createScope(data, date)
  const index = buildRuleIndex(data, date)
  return uniqueSorted(employeeIds).map((id) => resolveEmployee(scope, index, id))
}

/** Resolve everyone who has at least one employee record. */
export function resolveAll(data: Dataset, date: ISODate): ResolveResult[] {
  return resolve(data, allEmployeeIds(data), date)
}

function resolveEmployee(scope: Scope, index: ReadonlyMap<string, RuleSlot[]>, employeeId: Id): ResolveResult {
  const { data, date } = scope
  const record = scope.facts(employeeId)?.employee
  const name = (record ?? displayRecord(data, employeeId, date))?.name ?? ''
  const base = { employeeId, name, date }
  if (!record || !scope.employed(employeeId)) {
    return { ...base, employed: false, manager: null, groups: [], policies: [], emptyCategories: [] }
  }

  const policies: ResolvedPolicy[] = []
  const emptyCategories: string[] = []
  for (const category of sortedCategories(data)) {
    const evaluated = evaluateSlots(scope, employeeId, index.get(category.categoryKey) ?? [])
    const ctx = summaryContext(data, category)
    const make = (policyId: Id, via: ResolvedPolicy['via'], rule: { ruleId: Id; name: string } | null, explanation: ResolvedPolicy['explanation']): ResolvedPolicy => ({
      policyId, policyName: ctx.policyName(policyId), categoryKey: category.categoryKey, categoryLabel: category.label,
      via, ruleId: rule?.ruleId ?? null, ruleName: rule?.name ?? null, explanation,
    })

    if (category.limit === 'one') {
      const d = decideOne(category, evaluated, data)
      if (d.policyId !== null && d.via !== null) {
        policies.push(make(d.policyId, d.via, d.winner?.rule ?? null, explainOne(d, d.policyId, ctx)))
      } else if (category.required) {
        emptyCategories.push(category.categoryKey)
      }
      continue
    }
    for (const policyId of uniqueSorted(evaluated.map((r) => r.rule.policyId))) {
      const d = decideMany(policyId, evaluated)
      if (d.given && d.decider) {
        policies.push(make(policyId, d.decider.rule.isOverride ? 'override' : 'rule', d.decider.rule, explainMany(d, ctx)))
      }
    }
  }

  const order = new Map(sortedCategories(data).map((c, i) => [c.categoryKey, i]))
  return {
    ...base,
    employed: true,
    manager: record.managerId === null ? null : { employeeId: record.managerId, name: employeeName(data, record.managerId, date) },
    groups: scope.groupsOf(employeeId),
    policies: sortedBy(policies, byKey((p) => order.get(p.categoryKey) ?? null), byKey((p) => p.policyName), byKey((p) => p.policyId)),
    emptyCategories, // already in category order
  }
}

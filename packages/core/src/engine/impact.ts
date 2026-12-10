// impactedEmployees: who a change could affect. Errs on the side of including people:
// a superset only costs extra resolves, a missing employee leaves stale assignments.
import type { Condition } from '../types/condition'
import type { Dataset, ISODate, Id } from '../types/domain'
import type { Change } from '../types/engine'
import { isOnDate } from '../lib/dates'
import { uniqueSorted } from '../lib/sort'
import { createScope, dependentGroups } from './groups'
import { allEmployeeIds, employeeRecordOn } from './records'
import { categoryImpact, policyImpact } from './policy-changes'
import { tierRules } from './reorder'

/** The date from which a change takes effect. */
export function effectiveDateOf(change: Change): ISODate {
  switch (change.type) {
    case 'employee_added': {
      const { validFrom, joinDate } = change.employee
      return validFrom > joinDate ? validFrom : joinDate
    }
    case 'rule_saved': return change.rule.validFrom
    case 'group_saved': return change.group.validFrom
    default: return change.effectiveFrom
  }
}

export function impactedEmployees(before: Dataset, after: Dataset, change: Change): Id[] {
  const date = effectiveDateOf(change)
  switch (change.type) {
    case 'employee_added':
      return uniqueSorted([change.employee.employeeId, change.employee.managerId])
    case 'employee_updated': {
      const id = change.employeeId
      // The old and new manager's isManager / directReportCount can change.
      return uniqueSorted([id, employeeRecordOn(before, id, date)?.managerId, employeeRecordOn(after, id, date)?.managerId])
    }
    case 'rule_saved':
      return ruleMatchers([before, after], change.rule.ruleKey, date)
    case 'rule_ended':
      return ruleMatchers([before, after], change.ruleKey, date)
    case 'rule_draft_discarded':
      return []
    case 'policy_saved':
      return policyImpact(before, after, change, date)
    case 'category_updated':
      return categoryImpact(before, after, change, date)
    case 'rules_reordered':
      // Anyone matching any rule of the tier can see a different winner.
      return uniqueSorted(tierRules(before, change.categoryKey, change.isOverride, date).flatMap((r) => matchingEmployees(before, r.condition, date)))
    case 'group_saved':
      return uniqueSorted([...groupAffected([before, after], change.group.groupId, date), ...(change.include ?? []), ...(change.exclude ?? [])])
    case 'group_picks_changed':
      return uniqueSorted([
        ...groupAffected([before, after], change.groupId, date),
        ...change.include, ...change.exclude, ...change.remove,
      ])
  }
}

/** Employed people matching a condition on a date. */
export function matchingEmployees(data: Dataset, condition: Condition, date: ISODate): Id[] {
  const scope = createScope(data, date)
  return allEmployeeIds(data).filter((id) => scope.employed(id) && scope.evaluate(condition, id).matched)
}

/** Everyone matching any version of the rule in effect on `date`, in any of the datasets. */
function ruleMatchers(datasets: readonly Dataset[], ruleKey: Id, date: ISODate): Id[] {
  const ids: Id[] = []
  for (const data of datasets) {
    for (const r of data.rules) {
      if (r.ruleKey === ruleKey && isOnDate(r.validFrom, r.validTo, date)) ids.push(...matchingEmployees(data, r.condition, date))
    }
  }
  return uniqueSorted(ids)
}

/** Members, on any of the dates, of the group and of every group that depends on it. */
export function groupAffected(datasets: readonly Dataset[], groupId: Id, ...dates: ISODate[]): Id[] {
  const ids: Id[] = []
  for (const data of datasets) {
    const targets = [groupId, ...dependentGroups(data, groupId)]
    for (const date of dates) {
      const scope = createScope(data, date)
      for (const id of allEmployeeIds(data)) {
        if (targets.some((g) => scope.membership(g, id) !== null)) ids.push(id)
      }
    }
  }
  return uniqueSorted(ids)
}

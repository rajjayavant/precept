// Everything that must hold before a change is previewed or saved. Throws the API error.
import { applyChange, validateCategoryUpdate, validateGroup, validatePolicy, validateReorder, validateRule, type Change, type Dataset } from '@hr/core'
import { badRequest, conflict, notFound } from '../lib/errors'

const hasEmployee = (data: Dataset, id: string) => data.employees.some((e) => e.employeeId === id)

export function checkChange(data: Dataset, change: Change): Dataset {
  switch (change.type) {
    case 'employee_added': {
      const e = change.employee
      if (hasEmployee(data, e.employeeId)) throw conflict(`Employee "${e.employeeId}" already exists`)
      if (e.managerId && !hasEmployee(data, e.managerId)) throw badRequest(`Manager "${e.managerId}" does not exist`)
      break
    }
    case 'employee_updated': {
      if (!hasEmployee(data, change.employeeId)) throw notFound(`Employee "${change.employeeId}" not found`)
      const m = change.changes.managerId
      if (m === change.employeeId) throw badRequest('An employee cannot manage themselves')
      if (m && !hasEmployee(data, m)) throw badRequest(`Manager "${m}" does not exist`)
      break
    }
    case 'rule_saved': {
      const errors = validateRule(data, change.rule)
      if (errors.length) throw badRequest('The rule is not valid', errors)
      break
    }
    case 'rule_ended':
      if (!data.rules.some((r) => r.ruleKey === change.ruleKey)) throw notFound(`Rule "${change.ruleKey}" not found`)
      break
    case 'rules_reordered': {
      const errors = validateReorder(data, change)
      if (errors.length) throw badRequest('The new order is not valid', errors)
      break
    }
    case 'rule_draft_discarded':
      if (!data.rules.some((r) => r.ruleKey === change.ruleKey && r.status === 'draft')) throw notFound(`Rule "${change.ruleKey}" has no draft`)
      break
    case 'group_saved': {
      const errors = validateGroup(data, change.group, change.include ?? [])
      if (errors.length) throw badRequest('The group is not valid', errors)
      const unknown = [...(change.include ?? []), ...(change.exclude ?? [])].filter((id) => !hasEmployee(data, id))
      if (unknown.length) throw badRequest('Unknown employees', unknown.map((id) => ({ field: 'employeeId', message: `Employee "${id}" does not exist` })))
      break
    }
    case 'policy_saved': {
      const errors = validatePolicy(data, change.policy)
      if (errors.length) throw badRequest('The policy is not valid', errors)
      break
    }
    case 'category_updated': {
      const errors = validateCategoryUpdate(data, change)
      if (errors.length) throw badRequest('The category change is not valid', errors)
      break
    }
    case 'group_picks_changed': {
      if (!data.groups.some((g) => g.groupId === change.groupId)) throw notFound(`Group "${change.groupId}" not found`)
      const unknown = [...change.include, ...change.exclude, ...change.remove].filter((id) => !hasEmployee(data, id))
      if (unknown.length) throw badRequest('Unknown employees', unknown.map((id) => ({ field: 'employeeId', message: `Employee "${id}" does not exist` })))
      break
    }
  }
  try {
    return applyChange(data, change)
  } catch (e) {
    throw conflict(e instanceof Error ? e.message : String(e))
  }
}

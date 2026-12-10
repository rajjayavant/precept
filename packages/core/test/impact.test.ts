import { describe, expect, test } from 'bun:test'
import type { Change, Group } from '../src/index'
import { applyChange, impactedEmployees } from '../src/index'
import { sampleData } from '../src/fixtures/sample'
import { makeRule } from './helpers'

const impacted = (change: Change, data = sampleData) => impactedEmployees(data, applyChange(data, change), change)

describe('impactedEmployees', () => {
  test('employee changes include the old and new manager', () => {
    expect(impacted({ type: 'employee_updated', employeeId: 'emp_sofia', changes: { managerId: 'emp_maya' }, effectiveFrom: '2027-01-01' }))
      .toEqual(['emp_james', 'emp_maya', 'emp_sofia'])
    expect(impacted({ type: 'employee_added', employee: { ...sampleData.employees[0]!, employeeId: 'emp_x', managerId: 'emp_tom' } }))
      .toEqual(['emp_tom', 'emp_x'])
  })

  test('rule changes: everyone matching the old or the new condition', () => {
    const narrowed = makeRule({ ruleKey: 'ca_sick', ruleId: 'rule_ca_sick_v2', version: 2, policyId: 'pol_sick_ca', priority: 10,
      condition: { attribute: 'homeState', operator: 'eq', value: 'CA' }, validFrom: '2026-12-10' })
    // Old: works in CA (Maya, Priya, Carlos). New: lives in CA (Maya, Priya, Carlos, Noah).
    expect(impacted({ type: 'rule_saved', rule: narrowed })).toEqual(['emp_carlos', 'emp_maya', 'emp_noah', 'emp_priya'])
    expect(impacted({ type: 'rule_ended', ruleKey: 'salesforce_sales', effectiveFrom: '2026-12-10' })).toEqual(['emp_james', 'emp_lena'])
  })

  test('group changes reach members of groups that depend on it', () => {
    const outer: Group = { groupId: 'outer', validFrom: '2025-01-01', validTo: null, name: 'Outer', description: null,
      condition: { any: [{ inGroup: 'pilot-program' }, { attribute: 'department', operator: 'eq', value: 'Finance' }] } }
    const data = { ...sampleData, groups: [...sampleData.groups, outer] }
    expect(impacted({ type: 'group_picks_changed', groupId: 'pilot-program', include: ['emp_noah'], exclude: [], remove: [], effectiveFrom: '2026-12-10', actorId: 'x' }, data))
      .toEqual(['emp_daniel', 'emp_noah', 'emp_priya', 'emp_tom'])
  })
})

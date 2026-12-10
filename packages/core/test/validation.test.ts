import { describe, expect, test } from 'bun:test'
import type { Condition, Group, Rule } from '../src/index'
import { validateGroup, validateRule } from '../src/index'
import { sampleData } from '../src/fixtures/sample'
import { makeRule } from './helpers'

const base = (fields: Partial<Rule> = {}) => makeRule({ ruleKey: 'new_rule', name: 'New rule', policyId: 'pol_app_slack', priority: 99, condition: { all: [] }, ...fields })
const errorsFor = (fields: Partial<Rule>) => validateRule(sampleData, base(fields))
const fields = (fields: Partial<Rule>) => errorsFor(fields).map((e) => e.field)
const leaf = (attribute: string, operator: string, value?: unknown) => ({ attribute, operator, value }) as Condition

describe('validateRule', () => {
  test('every sample rule and group is valid', () => {
    for (const r of sampleData.rules) expect(validateRule(sampleData, r)).toEqual([])
    for (const g of sampleData.groups) expect(validateGroup(sampleData, g)).toEqual([])
  })

  test('the policy must exist and be active', () => {
    expect(fields({ policyId: 'pol_nope' })).toEqual(['policyId'])
    const inactive = { ...sampleData, policies: sampleData.policies.map((p) => (p.policyId === 'pol_app_slack' ? { ...p, active: false } : p)) }
    expect(validateRule(inactive, base())[0]?.message).toContain('inactive')
  })

  test('attributes must exist; custom.* is allowed', () => {
    expect(fields({ condition: leaf('shoeSize', 'eq', 9) })).toEqual(['condition.attribute'])
    expect(fields({ condition: leaf('custom.union', 'eq', 'yes') })).toEqual([])
  })

  test('operators must suit the attribute type', () => {
    expect(fields({ condition: leaf('department', 'gte', 'Sales') })).toEqual(['condition.operator'])
    expect(fields({ condition: leaf('employmentType', 'gt', 'contractor') })).toEqual(['condition.operator']) // unranked choice
    expect(fields({ condition: leaf('custom.union', 'gt', 'a') })).toEqual(['condition.operator'])
    expect(fields({ condition: leaf('level', 'gte', 'M1') })).toEqual([])
    expect(fields({ condition: leaf('level', 'between', 'M1') })).toEqual(['condition.operator'])
  })

  test('values must have the right shape', () => {
    expect(fields({ condition: leaf('department', 'in', 'Sales') })).toEqual(['condition.value'])
    expect(fields({ condition: leaf('department', 'in', []) })).toEqual(['condition.value'])
    expect(errorsFor({ condition: leaf('level', 'gte', 'CEO') })[0]?.message).toContain('a valid level')
    expect(fields({ condition: leaf('joinDate', 'lt', '2026/01/01') })).toEqual(['condition.value'])
    expect(fields({ condition: leaf('tenureYears', 'gte', '2') })).toEqual(['condition.value'])
    expect(fields({ condition: leaf('isManager', 'eq', 'yes') })).toEqual(['condition.value'])
    expect(fields({ condition: leaf('workState', 'isEmpty', 'CA') })).toEqual(['condition.value'])
    expect(fields({ condition: leaf('managerId', 'eq', 'emp_ghost') })).toEqual(['condition.value'])
    expect(fields({ condition: { all: [leaf('workState', 'isEmpty'), { not: leaf('level', 'in', ['VP', 'EXEC']) }] } })).toEqual([])
  })

  test('inGroup and employeeIn must reference things that exist', () => {
    expect(fields({ condition: { inGroup: 'no-such-group' } })).toEqual(['condition.inGroup'])
    expect(fields({ condition: { any: [{ employeeIn: ['emp_tom', 'emp_ghost'] }] } })).toEqual(['condition.any[0].employeeIn'])
    expect(fields({ condition: { employeeIn: [] } })).toEqual(['condition.employeeIn'])
  })

  test('exclude is rejected in "one" categories', () => {
    expect(fields({ policyId: 'pol_vacation_exec', effect: 'exclude' })).toEqual(['effect'])
    expect(fields({ policyId: 'pol_app_github', effect: 'exclude' })).toEqual([])
  })

  test('validTo must be after validFrom', () => {
    expect(fields({ validFrom: '2026-01-01', validTo: '2026-01-01' })).toEqual(['validTo'])
    expect(fields({ validFrom: '2026-01-01', validTo: '2026-01-02' })).toEqual([])
  })

  test('priority is unique per category and tier on overlapping dates', () => {
    expect(fields({ policyId: 'pol_app_github', priority: 10 })).toEqual(['priority']) // clashes with Slack (10)
    expect(errorsFor({ policyId: 'pol_app_github', priority: 10 })[0]?.message).toContain('"Everyone gets Slack"')
    expect(fields({ policyId: 'pol_app_github', priority: 10, isOverride: true, condition: { employeeIn: ['emp_tom'] } })).toEqual([]) // other tier
    expect(fields({ policyId: 'pol_vacation_senior', priority: 10, validFrom: '2020-01-01', validTo: '2025-01-01' })).toEqual([]) // no overlap
    expect(fields({ ruleKey: 'exec_vacation', policyId: 'pol_vacation_exec', priority: 10 })).toEqual([]) // its own versions
    expect(fields({ policyId: 'pol_vacation_senior', priority: 10 })).toEqual(['priority'])
  })

  test('an override must name employees with employeeIn', () => {
    expect(fields({ isOverride: true })).toEqual(['condition'])
    expect(fields({ isOverride: true, condition: { all: [{ employeeIn: ['emp_tom'] }, leaf('workCountry', 'eq', 'US')] } })).toEqual([])
  })
})

describe('validateGroup', () => {
  const g = (groupId: string, condition: Condition | null, extra: Partial<Group> = {}): Group =>
    ({ groupId, validFrom: '2026-01-01', validTo: null, name: groupId, description: null, condition, ...extra })

  test('condition checks apply to groups', () => {
    expect(validateGroup(sampleData, g('x', leaf('shoeSize', 'eq', 1))).map((e) => e.field)).toEqual(['condition.attribute'])
    expect(validateGroup(sampleData, g('x', null)).map((e) => e.message)).toEqual(['Add a condition or pick at least one person'])
    expect(validateGroup(sampleData, g('pilot-program', null))).toEqual([]) // has picks already
    expect(validateGroup(sampleData, g('x', null, { name: ' ', validTo: '2025-01-01' }), ['emp_tom']).map((e) => e.field)).toEqual(['name', 'validTo'])
  })

  test('cycles through inGroup are rejected, including self-reference', () => {
    expect(validateGroup(sampleData, g('self', { inGroup: 'self' }))[0]?.message).toBe("This group can't include itself")
    const data = { ...sampleData, groups: [...sampleData.groups, g('a', { inGroup: 'pilot-program' })] }
    const loop = validateGroup(data, g('pilot-program', { inGroup: 'a' }, { name: 'Pilot program' }))
    expect(loop[0]?.message).toBe('This group can\'t include "a", because that group already includes this one (Pilot program → a → Pilot program)')
    expect(validateGroup(data, g('b', { inGroup: 'a' }))).toEqual([]) // a chain is fine
  })

  test('a reference that ended before the new record starts is not a cycle', () => {
    const data = { ...sampleData, groups: [...sampleData.groups, g('a', { inGroup: 'pilot-program' }, { validFrom: '2025-01-01', validTo: '2026-01-01' })] }
    expect(validateGroup(data, g('pilot-program', { inGroup: 'a' }, { validFrom: '2026-01-01' }))).toEqual([])
  })
})

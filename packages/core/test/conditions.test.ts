import { describe, expect, test } from 'bun:test'
import type { Condition } from '../src/index'
import { evaluateCondition, type ConditionEnv } from '../src/engine/conditions'

const env = (values: Record<string, unknown>, member: string[] = []): ConditionEnv => ({
  employeeId: 'emp_a',
  values,
  isMember: (g) => member.includes(g),
  groupName: (g) => g.toUpperCase(),
  employeeName: (id) => (id === 'emp_a' ? 'Ann' : id === 'emp_b' ? 'Bob' : id),
})
const run = (c: Condition, e: ConditionEnv) => evaluateCondition(c, e)
const ca: Condition = { attribute: 'workState', operator: 'eq', value: 'CA' }

describe('evaluateCondition', () => {
  test('a leaf records a readable check with the actual value', () => {
    const r = run(ca, env({ workState: 'CA' }))
    expect(r).toEqual({ matched: true, checks: [{ text: 'Work state is CA (actual: CA)', actual: 'CA', passed: true }] })
    expect(run(ca, env({ workState: null })).checks[0]?.text).toBe('Work state is CA (actual: empty)')
  })

  test('all / any / not, with empty all = everyone and empty any = no one', () => {
    const hourly: Condition = { attribute: 'payType', operator: 'eq', value: 'hourly' }
    const e = env({ workState: 'CA', payType: 'salaried' })
    expect(run({ all: [ca, hourly] }, e).matched).toBe(false)
    expect(run({ all: [ca, hourly] }, e).checks).toHaveLength(2) // every leaf is explained
    expect(run({ any: [ca, hourly] }, e).matched).toBe(true)
    expect(run({ not: hourly }, e).matched).toBe(true)
    expect(run({ not: hourly }, e).checks[0]).toMatchObject({ text: 'Not: Pay type is hourly (actual: salaried)', passed: true })
    expect(run({ all: [] }, e).matched).toBe(true)
    expect(run({ any: [] }, e).matched).toBe(false)
  })

  test('inGroup and employeeIn', () => {
    expect(run({ inGroup: 'pilot' }, env({}, ['pilot'])).checks[0]?.text).toBe('In group "PILOT" (actual: member)')
    expect(run({ inGroup: 'pilot' }, env({})).matched).toBe(false)
    const picked = run({ employeeIn: ['emp_b', 'emp_a'] }, env({}))
    expect(picked.matched).toBe(true)
    expect(picked.checks[0]?.text).toBe('Employee is one of: Bob, Ann (actual: Ann)')
  })

  test('employee-valued attributes are shown by name', () => {
    const r = run({ attribute: 'managerId', operator: 'eq', value: 'emp_b' }, env({ managerId: 'emp_b' }))
    expect(r.checks[0]?.text).toBe('Manager is Bob (actual: Bob)')
  })

  test('unknown attributes and custom attributes', () => {
    expect(run({ attribute: 'shoeSize', operator: 'eq', value: 9 }, env({})).matched).toBe(false)
    const custom: Condition = { attribute: 'custom.union', operator: 'eq', value: 'true' }
    expect(run(custom, env({ 'custom.union': 'true' })).matched).toBe(true)
    expect(run(custom, env({})).matched).toBe(false)
  })
})

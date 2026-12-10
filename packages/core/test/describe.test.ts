import { describe, expect, test } from 'bun:test'
import type { Condition } from '../src/index'
import { describeCondition } from '../src/index'
import { sampleData } from '../src/fixtures/sample'

const text = (c: Condition) => describeCondition(c, sampleData)

describe('describeCondition', () => {
  test('nested ANDs and ORs read with parentheses', () => {
    expect(text({ all: [
      { attribute: 'workState', operator: 'eq', value: 'CA' },
      { any: [{ attribute: 'level', operator: 'eq', value: 'EXEC' }, { attribute: 'tenureYears', operator: 'gte', value: 2 }] },
    ] })).toBe('Work state is CA and (Level is EXEC or Tenure (years) is at least 2)')
  })

  test('empty all is Everyone, empty any is No one, single-item groups unwrap', () => {
    expect(text({ all: [] })).toBe('Everyone')
    expect(text({ any: [] })).toBe('No one')
    expect(text({ all: [{ any: [{ attribute: 'workCountry', operator: 'neq', value: 'US' }] }] })).toBe('Work country is not US')
  })

  test('groups, people and negation use names', () => {
    expect(text({ inGroup: 'pilot-program' })).toBe('In group "Pilot program"')
    expect(text({ employeeIn: ['emp_arjun'] })).toBe('Employee is one of: Arjun Mehta')
    expect(text({ attribute: 'managerId', operator: 'eq', value: 'emp_daniel' })).toBe('Manager is Daniel Kim')
    expect(text({ not: { attribute: 'employmentType', operator: 'in', value: ['contractor'] } })).toBe('not (Employment type is one of contractor)')
  })

  test('every sample rule has readable text', () => {
    const texts = sampleData.rules.map((r) => describeCondition(r.condition, sampleData))
    expect(texts).toContain('Pay type is hourly and Employment type is one of full_time, part_time and Work country is US')
    expect(texts.some((t) => t.includes('Unrecognised') || t.includes('undefined'))).toBe(false)
  })
})

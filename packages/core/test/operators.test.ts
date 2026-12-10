import { describe, expect, test } from 'bun:test'
import { OPERATORS, attributeDefinition } from '../src/index'
import { formatValue } from '../src/config/operators'

const def = (key: string) => {
  const d = attributeDefinition(key)
  if (!d) throw new Error(key)
  return d
}

describe('operators', () => {
  test('null never passes positive tests and passes isEmpty', () => {
    const state = def('workState')
    for (const op of ['eq', 'in', 'gt', 'gte', 'lt', 'lte', 'isNotEmpty'] as const) {
      expect(OPERATORS[op].evaluate(null, op === 'in' ? ['CA'] : 'CA', state)).toBe(false)
    }
    expect(OPERATORS.isEmpty.evaluate(null, undefined, state)).toBe(true)
    expect(OPERATORS.neq.evaluate(null, 'CA', state)).toBe(true)
    expect(OPERATORS.notIn.evaluate(null, ['CA'], state)).toBe(true)
  })

  test('ranked choices compare by position in LEVELS', () => {
    const level = def('level')
    expect(OPERATORS.gte.evaluate('M1', 'IC5', level)).toBe(true)
    expect(OPERATORS.gt.evaluate('IC5', 'M1', level)).toBe(false)
    expect(OPERATORS.lte.evaluate('DIR', 'EXEC', level)).toBe(true)
    expect(OPERATORS.gte.evaluate('CEO', 'IC1', level)).toBe(false) // unknown level never compares
  })

  test('numbers and dates compare by value', () => {
    expect(OPERATORS.gte.evaluate(2, 2, def('tenureYears'))).toBe(true)
    expect(OPERATORS.lt.evaluate('2026-01-01', '2026-06-01', def('joinDate'))).toBe(true)
    expect(OPERATORS.gt.evaluate('2', 1, def('tenureYears'))).toBe(false) // strings are not numbers
  })

  test('describe reads as plain language', () => {
    expect(OPERATORS.eq.describe('Work state', 'CA')).toBe('Work state is CA')
    expect(OPERATORS.gte.describe('Tenure (years)', 2, 'number')).toBe('Tenure (years) is at least 2')
    expect(OPERATORS.in.describe('Level', ['EXEC', 'VP'])).toBe('Level is one of EXEC, VP')
    expect(OPERATORS.lt.describe('Join date', '2026-01-01', 'date')).toBe('Join date is before 2026-01-01')
    expect(formatValue(true)).toBe('yes')
    expect(formatValue(null)).toBe('empty')
  })
})

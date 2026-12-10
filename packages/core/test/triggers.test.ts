import { describe, expect, test } from 'bun:test'
import { findTimeTriggers } from '../src/index'
import { tenureCrossings } from '../src/engine/tenure'
import { SAMPLE_TODAY, sampleData } from '../src/fixtures/sample'

describe('findTimeTriggers', () => {
  const triggers = findTimeTriggers(sampleData, '2026-06-01', '2026-12-31')
  const at = (date: string) => triggers.filter((t) => t.date === date)

  test('tenure crossings for Tom (5 years) and Sofia (2 years)', () => {
    expect(at('2026-12-15')).toContainEqual({ date: '2026-12-15', reason: 'Tenure reaches 5 years (rule "401k Enhanced Match at 5 years" v1)', employeeIds: ['emp_tom'] })
    expect(at('2026-12-20')).toContainEqual({ date: '2026-12-20', reason: 'Tenure reaches 2 years (rule "Senior Vacation" v2)', employeeIds: ['emp_sofia'] })
  })

  test('rule versions starting and ending', () => {
    const july = at('2026-07-01').map((t) => t.reason)
    expect(july).toContain('Rule "Senior Vacation" v2 starts')
    expect(july).toContain('Rule "Senior Vacation" v1 ends')
  })

  test('records, exits, joins and picks', () => {
    expect(at('2026-08-31')).toContainEqual({ date: '2026-08-31', reason: 'Ben Foster leaves', employeeIds: ['emp_ben', 'emp_wei'] })
    expect(at('2026-09-01').map((t) => t.reason)).toContain('James Okafor: record starts (Promoted to CRO)')
    expect(at('2026-11-01').map((t) => t.reason)).toContain('Priya Sharma added to group "Pilot program"')
    expect(findTimeTriggers(sampleData, SAMPLE_TODAY, '2027-01-31').map((t) => t.reason)).toContain('Zoe Martin joins')
  })

  test('the window is (from, to] and output is sorted by date, then reason', () => {
    expect(triggers.every((t) => t.date > '2026-06-01' && t.date <= '2026-12-31')).toBe(true)
    const keys = triggers.map((t) => `${t.date}|${t.reason}`)
    expect(keys).toEqual([...keys].sort())
    expect(findTimeTriggers(sampleData, '2026-12-15', '2026-12-31').some((t) => t.date === '2026-12-15')).toBe(false)
  })

  test('tenure crossings use the right boundary per operator', () => {
    expect(tenureCrossings('gte', 2)).toEqual([2])
    expect(tenureCrossings('gt', 2)).toEqual([3])
    expect(tenureCrossings('lt', 2)).toEqual([2])
    expect(tenureCrossings('lte', 2)).toEqual([3])
    expect(tenureCrossings('gte', 2.5)).toEqual([3])
    expect(tenureCrossings('eq', 2)).toEqual([2, 3])
    expect(tenureCrossings('in', 2)).toEqual([])
  })
})

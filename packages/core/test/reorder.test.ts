import { describe, expect, test } from 'bun:test'
import type { Change } from '../src/index'
import { applyChange, impactedEmployees, preview, validateReorder } from '../src/index'
import { sampleData } from '../src/fixtures/sample'
import { resolveOne } from './helpers'

const reorder = (order: string[], effectiveFrom = '2026-12-10'): Extract<Change, { type: 'rules_reordered' }> =>
  ({ type: 'rules_reordered', categoryKey: 'time_off.vacation', isOverride: false, order, effectiveFrom, actorId: 'usr_hr', at: '2026-12-10T09:00:00.000Z' })

describe('rules_reordered', () => {
  test('new versions with priorities 10, 20 from the effective date; old versions closed', () => {
    const after = applyChange(sampleData, reorder(['senior_vacation', 'exec_vacation']))
    const senior = after.rules.filter((r) => r.ruleKey === 'senior_vacation').sort((a, b) => a.version - b.version)
    expect(senior.map((r) => [r.version, r.priority, r.validFrom, r.validTo])).toEqual([
      [1, 20, '2025-01-01', '2026-07-01'], [2, 20, '2026-07-01', '2026-12-10'], [3, 10, '2026-12-10', null],
    ])
    expect(senior[2]).toMatchObject({ ruleId: 'rule_senior_vacation_v3', createdBy: 'usr_hr', createdAt: '2026-12-10T09:00:00.000Z' })
    const exec = after.rules.filter((r) => r.ruleKey === 'exec_vacation').sort((a, b) => a.version - b.version)
    expect(exec.map((r) => [r.version, r.priority, r.validFrom, r.validTo])).toEqual([[1, 10, '2025-01-01', '2026-12-10'], [2, 20, '2026-12-10', null]])
  })

  test('the exec in CA switches to Senior Vacation from that date, and only then', () => {
    const change = reorder(['senior_vacation', 'exec_vacation'])
    const after = applyChange(sampleData, change)
    const vacation = (d: typeof sampleData, date: string) => resolveOne(d, 'emp_maya', date).policies.find((p) => p.categoryKey === 'time_off.vacation')?.policyName
    expect(vacation(after, '2026-12-09')).toBe('Exec Vacation')
    expect(vacation(after, '2026-12-10')).toBe('Senior Vacation')
    expect(impactedEmployees(sampleData, after, change)).toContain('emp_maya')
    const maya = preview(sampleData, change).find((d) => d.employeeId === 'emp_maya')
    expect(maya?.switched.map((s) => [s.from.policyName, s.to.policyName])).toEqual([['Exec Vacation', 'Senior Vacation']])
  })

  test('an unchanged order changes nothing; a version starting that day is changed in place', () => {
    expect(applyChange(sampleData, reorder(['exec_vacation', 'senior_vacation'])).rules).toEqual(sampleData.rules)
    const after = applyChange(sampleData, reorder(['senior_vacation', 'exec_vacation'], '2026-07-01'))
    const senior = after.rules.filter((r) => r.ruleKey === 'senior_vacation')
    expect(senior.map((r) => [r.version, r.priority])).toEqual([[1, 20], [2, 10]])
  })

  test('validateReorder: every active rule of the tier exactly once', () => {
    expect(validateReorder(sampleData, reorder(['senior_vacation', 'exec_vacation']))).toEqual([])
    expect(validateReorder(sampleData, reorder(['senior_vacation'])).map((e) => e.message)).toEqual(['"Execs get Exec Vacation" is missing from the new order'])
    expect(validateReorder(sampleData, reorder(['senior_vacation', 'senior_vacation', 'exec_vacation'])).map((e) => e.message)).toEqual(['"senior_vacation" appears more than once'])
    expect(validateReorder(sampleData, reorder(['senior_vacation', 'exec_vacation', 'ca_sick']))[0]?.message).toContain('"ca_sick" is not one of the active Vacation rules')
    expect(validateReorder(sampleData, { ...reorder([]), categoryKey: 'nope' })[0]?.field).toBe('categoryKey')
  })
})

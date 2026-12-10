import { describe, expect, test } from 'bun:test'
import type { Change, Dataset } from '../src/index'
import { applyChange } from '../src/index'
import { sampleData } from '../src/fixtures/sample'
import { deepFreeze, makeEmployee, makeRule } from './helpers'

const frozen: Dataset = deepFreeze(structuredClone(sampleData))
const recordsOf = (data: Dataset, id: string) => data.employees.filter((e) => e.employeeId === id)

describe('applyChange', () => {
  test('never mutates its input, for every change type', () => {
    const snapshot = JSON.stringify(frozen)
    const changes: Change[] = [
      { type: 'employee_added', employee: makeEmployee({ employeeId: 'emp_new' }) },
      { type: 'employee_updated', employeeId: 'emp_sofia', changes: { workState: 'CA' }, effectiveFrom: '2027-01-01' },
      { type: 'rule_saved', rule: makeRule({ ruleKey: 'exec_vacation', version: 2, policyId: 'pol_vacation_exec', condition: { all: [] }, validFrom: '2027-01-01' }) },
      { type: 'rule_ended', ruleKey: 'ca_sick', effectiveFrom: '2027-01-01' },
      { type: 'group_saved', group: { groupId: 'pilot-program', validFrom: '2027-01-01', validTo: null, name: 'Pilot v2', description: null, condition: null } },
      { type: 'group_picks_changed', groupId: 'pilot-program', include: ['emp_tom'], exclude: ['emp_daniel'], remove: ['emp_priya'], effectiveFrom: '2027-01-01', actorId: 'usr_hannah' },
    ]
    for (const c of changes) applyChange(frozen, c) // would throw on a frozen object if it mutated
    expect(JSON.stringify(frozen)).toBe(snapshot)
  })

  test('employee_updated splits the current record at the effective date', () => {
    const after = applyChange(frozen, { type: 'employee_updated', employeeId: 'emp_sofia', changes: { workState: 'CA', workCity: 'Los Angeles', changeNote: 'Moved to LA' }, effectiveFrom: '2027-01-01' })
    const [old, next] = recordsOf(after, 'emp_sofia')
    expect(old).toMatchObject({ validFrom: '2024-12-20', validTo: '2027-01-01', workState: 'TX', changeNote: null })
    expect(next).toMatchObject({ validFrom: '2027-01-01', validTo: null, workState: 'CA', workCity: 'Los Angeles', changeNote: 'Moved to LA', name: 'Sofia Alvarez' })
  })

  test('employee_updated on a record start date replaces fields in place', () => {
    const after = applyChange(frozen, { type: 'employee_updated', employeeId: 'emp_priya', changes: { workCity: 'Oakland' }, effectiveFrom: '2026-06-01' })
    const records = recordsOf(after, 'emp_priya')
    expect(records).toHaveLength(2)
    expect(records[1]).toMatchObject({ validFrom: '2026-06-01', validTo: null, workCity: 'Oakland', workState: 'CA' })
  })

  test('employee_updated ignores keys set to undefined', () => {
    const after = applyChange(frozen, { type: 'employee_updated', employeeId: 'emp_tom', changes: { department: undefined, level: 'IC5' }, effectiveFrom: '2027-01-01' })
    expect(recordsOf(after, 'emp_tom')[1]).toMatchObject({ department: 'Finance', level: 'IC5' })
  })

  test('employee_updated refuses to back-date before a future record', () => {
    expect(() => applyChange(frozen, { type: 'employee_updated', employeeId: 'emp_priya', changes: { level: 'IC4' }, effectiveFrom: '2026-05-01' })).toThrow('already has a record starting 2026-06-01')
    expect(() => applyChange(frozen, { type: 'employee_updated', employeeId: 'emp_zoe', changes: { level: 'IC4' }, effectiveFrom: '2026-01-01' })).toThrow('no record')
  })

  test('rule_saved closes the version in effect and keeps history; a draft closes nothing', () => {
    const v3 = makeRule({ ruleKey: 'senior_vacation', ruleId: 'rule_senior_vacation_v3', version: 3, policyId: 'pol_vacation_senior', condition: { all: [] }, validFrom: '2027-01-01' })
    const versions = applyChange(frozen, { type: 'rule_saved', rule: v3 }).rules.filter((r) => r.ruleKey === 'senior_vacation')
    expect(versions.map((r) => [r.version, r.validFrom, r.validTo])).toEqual([
      [1, '2025-01-01', '2026-07-01'], [2, '2026-07-01', '2027-01-01'], [3, '2027-01-01', null],
    ])
    const draft = applyChange(frozen, { type: 'rule_saved', rule: { ...v3, status: 'draft' } }).rules.filter((r) => r.ruleKey === 'senior_vacation')
    expect(draft.find((r) => r.version === 2)?.validTo).toBeNull()
  })

  test('rule_ended closes the version in effect', () => {
    const after = applyChange(frozen, { type: 'rule_ended', ruleKey: 'ca_sick', effectiveFrom: '2027-01-01' })
    expect(after.rules.find((r) => r.ruleKey === 'ca_sick')?.validTo).toBe('2027-01-01')
    expect(() => applyChange(frozen, { type: 'rule_ended', ruleKey: 'nope', effectiveFrom: '2027-01-01' })).toThrow()
  })

  test('group_saved closes the previous record', () => {
    const after = applyChange(frozen, { type: 'group_saved', group: { groupId: 'california-hourly', validFrom: '2027-01-01', validTo: null, name: 'CA hourly', description: null, condition: null } })
    expect(after.groups.filter((g) => g.groupId === 'california-hourly').map((g) => g.validTo)).toEqual(['2027-01-01', null])
  })

  test('group_picks_changed closes open picks and adds new ones', () => {
    const after = applyChange(frozen, { type: 'group_picks_changed', groupId: 'pilot-program', include: ['emp_tom'], exclude: ['emp_daniel'], remove: ['emp_priya'], effectiveFrom: '2027-01-01', actorId: 'usr_hannah' })
    const picks = after.groupPicks.filter((p) => p.groupId === 'pilot-program').map((p) => [p.employeeId, p.mode, p.validFrom, p.validTo])
    expect(picks).toEqual([
      ['emp_daniel', 'include', '2026-03-01', '2027-01-01'],
      ['emp_priya', 'include', '2026-11-01', '2027-01-01'],
      ['emp_tom', 'include', '2027-01-01', null],
      ['emp_daniel', 'exclude', '2027-01-01', null],
    ])
  })
})

import { describe, expect, test } from 'bun:test'
import type { Dataset } from '../src/index'
import { preview, resolve } from '../src/index'
import { SAMPLE_TODAY, sampleData } from '../src/fixtures/sample'
import { makeRule, resolveOne } from './helpers'

const ids = (list: { policyId: string }[]) => list.map((p) => p.policyId)

describe('preview', () => {
  test('onboarding the pre-hire lists everything she gains, and her manager becomes a manager', () => {
    const zoe = sampleData.employees.find((e) => e.employeeId === 'emp_zoe')
    if (!zoe) throw new Error('fixture')
    const withoutZoe: Dataset = { ...sampleData, employees: sampleData.employees.filter((e) => e !== zoe) }
    const diffs = preview(withoutZoe, { type: 'employee_added', employee: zoe })
    expect(diffs.map((d) => d.employeeId)).toEqual(['emp_wei', 'emp_zoe'])
    const [wei, mine] = diffs
    expect(mine?.effectiveFrom).toBe('2027-01-04')
    expect(ids(mine?.gained ?? [])).toEqual(ids(resolveOne(sampleData, 'emp_zoe', '2027-01-04').policies))
    expect(mine).toMatchObject({ lost: [], switched: [], managerChanged: { from: null, to: 'emp_wei' } })
    expect(ids(wei?.gained ?? [])).toEqual(['pol_training_manager'])
  })

  test('a relocation shows switched policies', () => {
    // Rebuild Priya as if she never moved, then preview the move.
    const mumbai = sampleData.employees.filter((e) => e.employeeId === 'emp_priya').map((e) => ({ ...e, validTo: null }))[0]
    if (!mumbai) throw new Error('fixture')
    const data: Dataset = { ...sampleData, employees: [...sampleData.employees.filter((e) => e.employeeId !== 'emp_priya'), mumbai] }
    const [diff, ...rest] = preview(data, { type: 'employee_updated', employeeId: 'emp_priya', effectiveFrom: '2026-06-01',
      changes: { workCountry: 'US', workState: 'CA', workCity: 'San Francisco', homeCountry: 'US', homeState: 'CA', legalEntity: 'Foresight Inc.' } })
    expect(rest).toEqual([])
    expect(diff?.switched.map((s) => [s.from.policyId, s.to.policyId])).toEqual([
      ['pol_sick_standard', 'pol_sick_ca'],
      ['pol_pay_monthly', 'pol_pay_biweekly'],
      ['pol_holiday_in', 'pol_holiday_us'],
      ['pol_medical_in', 'pol_medical_us_ppo'],
    ])
    expect(ids(diff?.gained ?? [])).toEqual(['pol_401k_standard', 'pol_perk_commuter', 'pol_training_ca_resident', 'pol_ack_ca_meal'])
    expect(diff?.lost).toEqual([])
  })

  test('a draft rule previews who would gain the policy, without changing anything', () => {
    const draft = makeRule({ ruleKey: 'notion_ai_engineering', name: 'Notion AI for Engineering', policyId: 'pol_app_notion_ai',
      condition: { attribute: 'department', operator: 'eq', value: 'Engineering' }, priority: 60, validFrom: SAMPLE_TODAY, status: 'draft' })
    const diffs = preview(sampleData, { type: 'rule_saved', rule: draft })
    expect(diffs.map((d) => [d.employeeId, ids(d.gained)])).toEqual([
      ['emp_arjun', ['pol_app_notion_ai']], ['emp_wei', ['pol_app_notion_ai']],
    ])
    expect(JSON.stringify(resolve(sampleData, ['emp_arjun'], SAMPLE_TODAY))).not.toContain('pol_app_notion_ai')
  })

  test('a no-op change returns an empty list', () => {
    expect(preview(sampleData, { type: 'employee_updated', employeeId: 'emp_daniel', changes: { department: 'Engineering' }, effectiveFrom: SAMPLE_TODAY })).toEqual([])
    const sameAgain = makeRule({ ruleKey: 'exec_vacation', ruleId: 'rule_exec_vacation_v2', version: 2, name: 'Execs get Exec Vacation',
      policyId: 'pol_vacation_exec', priority: 10, condition: { attribute: 'level', operator: 'eq', value: 'EXEC' }, validFrom: SAMPLE_TODAY })
    expect(preview(sampleData, { type: 'rule_saved', rule: sameAgain })).toEqual([])
  })

  test('group pick changes show group and policy differences', () => {
    const [diff] = preview(sampleData, { type: 'group_picks_changed', groupId: 'pilot-program', include: ['emp_tom'], exclude: [], remove: [], effectiveFrom: SAMPLE_TODAY, actorId: 'usr_hannah' })
    expect(diff).toMatchObject({ employeeId: 'emp_tom', groupsGained: ['pilot-program'], groupsLost: [] })
    expect(ids(diff?.gained ?? [])).toEqual(['pol_app_notion_ai'])
  })
})

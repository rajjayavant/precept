import { describe, expect, test } from 'bun:test'
import type { Dataset } from '../src/index'
import { applyChange, resolve, resolveAll } from '../src/index'
import { SAMPLE_TODAY, sampleData } from '../src/fixtures/sample'
import { hasPolicy, inCategory, makeEmployee, makeRule, resolveOne, shuffleDataset } from './helpers'

const on = (id: string, date = SAMPLE_TODAY) => resolveOne(sampleData, id, date)
const ruleCheck = (id: string, date: string, categoryKey: string, ruleKey: string) =>
  inCategory(on(id, date), categoryKey)?.explanation.ruleChecks.find((c) => c.ruleKey === ruleKey)

describe('determinism', () => {
  test('shuffled input gives byte-identical output', () => {
    for (const date of ['2026-02-01', '2026-08-31', SAMPLE_TODAY, '2027-01-04']) {
      const expected = JSON.stringify(resolveAll(sampleData, date))
      for (const seed of [1, 7, 42]) expect(JSON.stringify(resolveAll(shuffleDataset(sampleData, seed), date))).toBe(expected)
    }
  })

  test('resolve returns sorted, de-duplicated employees', () => {
    expect(resolve(sampleData, ['emp_tom', 'emp_ben', 'emp_tom'], SAMPLE_TODAY).map((r) => r.employeeId)).toEqual(['emp_ben', 'emp_tom'])
    expect(resolveAll(sampleData, SAMPLE_TODAY)).toHaveLength(13)
  })

  test('policies are ordered by category sortOrder, then name', () => {
    const r = on('emp_maya')
    const order = new Map(sampleData.categories.map((c) => [c.categoryKey, c.sortOrder]))
    const keys = r.policies.map((p) => [order.get(p.categoryKey) ?? 0, p.policyName] as const)
    expect(keys).toEqual([...keys].sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)))
  })
})

describe('targeting styles', () => {
  test('employment type: hourly W-2 gets shifts and overtime; contractor gets no laptop or PPO', () => {
    const carlos = on('emp_carlos')
    expect(inCategory(carlos, 'shift_policy')?.policyId).toBe('pol_shift_overtime')
    expect(inCategory(carlos, 'work_schedule')?.policyId).toBe('pol_work_hourly')
    const arjun = on('emp_arjun')
    expect(hasPolicy(arjun, 'pol_equip_laptop')).toBe(false)
    expect(inCategory(arjun, 'benefit.medical')).toBeUndefined()
    expect(inCategory(arjun, 'shift_policy')).toBeUndefined()
  })

  test('location: work state vs home state', () => {
    const noah = on('emp_noah') // works for NY, lives in CA
    expect(hasPolicy(noah, 'pol_training_ca_resident')).toBe(true)
    expect(hasPolicy(noah, 'pol_ack_ca_meal')).toBe(false)
    expect(inCategory(noah, 'time_off.sick')?.policyId).toBe('pol_sick_standard')
    const carlos = on('emp_carlos')
    expect(hasPolicy(carlos, 'pol_ack_ca_meal')).toBe(true)
    expect(inCategory(carlos, 'time_off.sick')?.policyId).toBe('pol_sick_ca')
  })

  test('tenure: the day before vs the day of the anniversary', () => {
    expect(inCategory(on('emp_sofia', '2026-12-19'), 'time_off.vacation')?.policyId).toBe('pol_vacation_standard')
    expect(inCategory(on('emp_sofia', '2026-12-20'), 'time_off.vacation')?.policyId).toBe('pol_vacation_senior')
    expect(inCategory(on('emp_tom', '2026-12-14'), 'benefit.retirement')?.policyId).toBe('pol_401k_standard')
    expect(inCategory(on('emp_tom', '2026-12-15'), 'benefit.retirement')?.policyId).toBe('pol_401k_enhanced')
  })

  test('department: Lena moves from Engineering to Sales', () => {
    const before = on('emp_lena', '2026-09-30'), after = on('emp_lena', '2026-10-01')
    for (const id of ['pol_app_github', 'pol_perk_monitor', 'pol_equip_monitor']) {
      expect(hasPolicy(before, id)).toBe(true)
      expect(hasPolicy(after, id)).toBe(false)
    }
    expect(hasPolicy(before, 'pol_app_salesforce')).toBe(false)
    expect(hasPolicy(after, 'pol_app_salesforce')).toBe(true)
  })

  test('org chart: managers get manager training, and it goes when the last report leaves', () => {
    expect(hasPolicy(on('emp_daniel'), 'pol_training_manager')).toBe(true)
    expect(hasPolicy(on('emp_wei', '2026-08-30'), 'pol_training_manager')).toBe(true)
    expect(hasPolicy(on('emp_wei', '2026-08-31'), 'pol_training_manager')).toBe(false)
  })

  test('manual override: Arjun is paid monthly', () => {
    const pay = inCategory(on('emp_arjun'), 'pay_schedule')
    expect(pay).toMatchObject({ policyId: 'pol_pay_monthly', via: 'override', ruleId: 'rule_arjun_monthly_v1' })
    expect(pay?.explanation.summary).toBe('Monthly, from manual override "Always pay Arjun monthly".')
  })
})

describe('conflicts', () => {
  test('exec in CA gets Exec Vacation; Senior Vacation is outranked', () => {
    const vacation = inCategory(on('emp_maya'), 'time_off.vacation')
    expect(vacation?.policyId).toBe('pol_vacation_exec')
    expect(vacation?.explanation.summary).toBe(
      'Exec Vacation, from rule "Execs get Exec Vacation" (v1, priority 10). Also matched: "Senior Vacation" (priority 20), outranked.',
    )
    expect(vacation?.explanation.ruleChecks.map((c) => [c.ruleKey, c.outcome])).toEqual([
      ['exec_vacation', 'won'], ['senior_vacation', 'outranked'],
    ])
  })

  test('promotion: Exec Vacation beats Senior Vacation from the promotion date', () => {
    expect(inCategory(on('emp_james', '2026-08-31'), 'time_off.vacation')?.policyId).toBe('pol_vacation_senior')
    expect(inCategory(on('emp_james', '2026-09-01'), 'time_off.vacation')?.policyId).toBe('pol_vacation_exec')
    expect(ruleCheck('emp_james', '2026-09-01', 'time_off.vacation', 'senior_vacation')?.outcome).toBe('outranked')
  })

  test('an override beats a normal rule', () => {
    const data = applyChange(sampleData, { type: 'rule_saved', rule: makeRule({
      ruleKey: 'priya_biweekly', name: 'Keep Priya on US payroll', policyId: 'pol_pay_biweekly',
      condition: { employeeIn: ['emp_priya'] }, isOverride: true, priority: 20,
    }) })
    const pay = inCategory(resolveOne(data, 'emp_priya', '2026-02-01'), 'pay_schedule')
    expect(pay).toMatchObject({ policyId: 'pol_pay_biweekly', via: 'override' })
    expect(pay?.explanation.ruleChecks.find((c) => c.ruleKey === 'global_monthly')?.outcome).toBe('outranked')
  })

  test('an exclude beats an include: no GitHub for contractors', () => {
    expect(hasPolicy(on('emp_arjun'), 'pol_app_github')).toBe(false)
    expect(hasPolicy(on('emp_daniel'), 'pol_app_github')).toBe(true)
  })

  test('an override include beats a normal exclude', () => {
    const data = applyChange(sampleData, { type: 'rule_saved', rule: makeRule({
      ruleKey: 'github_for_arjun', name: 'GitHub for Arjun', policyId: 'pol_app_github',
      condition: { employeeIn: ['emp_arjun'] }, isOverride: true, priority: 10,
    }) })
    const github = resolveOne(data, 'emp_arjun', SAMPLE_TODAY).policies.find((p) => p.policyId === 'pol_app_github')
    expect(github?.via).toBe('override')
    expect(github?.explanation.ruleChecks.map((c) => [c.ruleKey, c.outcome])).toEqual([
      ['github_for_arjun', 'won'], ['no_github_contractors', 'outranked'], ['github_engineering', 'outranked'],
    ])
  })

  test('ruleId breaks a priority tie deterministically', () => {
    const tie = (key: string, policyId: string) => makeRule({ ruleKey: key, ruleId: key, policyId, priority: 5, condition: { all: [] } })
    const data = { ...sampleData, rules: [...sampleData.rules, tie('b_tie', 'pol_expense_exec'), tie('a_tie', 'pol_expense_standard')] }
    expect(inCategory(resolveOne(data, 'emp_tom', SAMPLE_TODAY), 'expense')?.ruleId).toBe('a_tie')
  })
})

describe('dates', () => {
  test("Priya's relocation: Mumbai in February, San Francisco in December", () => {
    const feb = on('emp_priya', '2026-02-01'), dec = on('emp_priya', SAMPLE_TODAY)
    const pick = (r: typeof feb, k: string) => inCategory(r, k)?.policyId
    expect([pick(feb, 'pay_schedule'), pick(dec, 'pay_schedule')]).toEqual(['pol_pay_monthly', 'pol_pay_biweekly'])
    expect([pick(feb, 'holiday_calendar'), pick(dec, 'holiday_calendar')]).toEqual(['pol_holiday_in', 'pol_holiday_us'])
    expect([pick(feb, 'benefit.medical'), pick(dec, 'benefit.medical')]).toEqual(['pol_medical_in', 'pol_medical_us_ppo'])
    expect([pick(feb, 'time_off.sick'), pick(dec, 'time_off.sick')]).toEqual(['pol_sick_standard', 'pol_sick_ca'])
  })

  test('terminated: employed on the last day, not on the exit date', () => {
    expect(on('emp_ben', '2026-08-30').employed).toBe(true)
    expect(on('emp_ben', '2026-08-31')).toMatchObject({ employed: false, policies: [], groups: [], manager: null, name: 'Ben Foster' })
  })

  test('pre-hire: not employed before the join date, employed on it', () => {
    expect(on('emp_zoe', '2027-01-03').employed).toBe(false)
    expect(on('emp_zoe', '2026-11-01')).toMatchObject({ employed: false, name: 'Zoe Martin' }) // before any record
    const first = on('emp_zoe', '2027-01-04')
    expect(first.employed).toBe(true)
    expect(first.policies.length).toBeGreaterThan(10)
  })

  test('unknown employee resolves to not employed', () => {
    expect(on('emp_nobody')).toMatchObject({ employeeId: 'emp_nobody', name: '', employed: false })
  })
})

describe('result shape', () => {
  test('manager and groups appear in the result', () => {
    const daniel = on('emp_daniel')
    expect(daniel.manager).toEqual({ employeeId: 'emp_maya', name: 'Maya Chen' })
    expect(daniel.groups).toEqual([
      { groupId: 'engineering-leads', name: 'Engineering leads', via: 'condition' },
      { groupId: 'pilot-program', name: 'Pilot program', via: 'picked' },
    ])
    expect(on('emp_maya').manager).toBeNull()
    expect(on('emp_carlos').groups).toEqual([{ groupId: 'california-hourly', name: 'California hourly staff', via: 'condition' }])
  })

  test('group-driven policies explain the group check', () => {
    const training = on('emp_carlos').policies.find((p) => p.policyId === 'pol_training_meal_rest')
    expect(training?.explanation.ruleChecks[0]?.checks[0]?.text).toBe('In group "California hourly staff" (actual: member)')
  })

  test('emptyCategories lists required "one" categories with no policy', () => {
    const data: Dataset = {
      employees: [makeEmployee({ employeeId: 'e1' })], groups: [], groupPicks: [], rules: [],
      policies: [{ policyId: 'p1', categoryKey: 'pay', name: 'Weekly', description: null, settings: {}, active: true }],
      categories: [
        { categoryKey: 'pay', label: 'Pay', limit: 'one', required: true, defaultPolicyId: null, sortOrder: 1 },
        { categoryKey: 'shift', label: 'Shift', limit: 'one', required: false, defaultPolicyId: null, sortOrder: 2 },
      ],
    }
    expect(resolveOne(data, 'e1', '2026-01-01').emptyCategories).toEqual(['pay'])
    expect(on('emp_maya').emptyCategories).toEqual([])
  })

  test('draft rules and inactive policies are ignored', () => {
    const draft = makeRule({ ruleKey: 'draft_rule', policyId: 'pol_app_salesforce', condition: { all: [] }, status: 'draft' })
    expect(hasPolicy(resolveOne({ ...sampleData, rules: [...sampleData.rules, draft] }, 'emp_tom', SAMPLE_TODAY), 'pol_app_salesforce')).toBe(false)
    const inactive = { ...sampleData, policies: sampleData.policies.map((p) => (p.policyId === 'pol_app_slack' ? { ...p, active: false } : p)) }
    expect(hasPolicy(resolveOne(inactive, 'emp_tom', SAMPLE_TODAY), 'pol_app_slack')).toBe(false)
  })
})

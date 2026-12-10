import { describe, expect, test } from 'bun:test'
import type { Change, Policy } from '../src/index'
import { applyChange, impactedEmployees, preview, resolveAll, validateCategoryUpdate, validatePolicy } from '../src/index'
import { sampleData } from '../src/fixtures/sample'

const D = '2026-12-10'
const policy = (id: string): Policy => {
  const p = sampleData.policies.find((x) => x.policyId === id)
  if (!p) throw new Error(id)
  return p
}
const saved = (p: Policy): Change => ({ type: 'policy_saved', policy: p, effectiveFrom: D })
const vacationDefault = (defaultPolicyId: string | null, required = true): Extract<Change, { type: 'category_updated' }> =>
  ({ type: 'category_updated', categoryKey: 'time_off.vacation', defaultPolicyId, required, effectiveFrom: D })
const holders = (data: typeof sampleData, policyId: string, via?: string) =>
  resolveAll(data, D).filter((r) => r.policies.some((p) => p.policyId === policyId && (!via || p.via === via))).map((r) => r.employeeId)

describe('policy_saved', () => {
  test('name, description and settings changes affect nobody', () => {
    const change = saved({ ...policy('pol_vacation_senior'), name: 'Senior Vacation (2027)', settings: { daysPerYear: 22 } })
    const after = applyChange(sampleData, change)
    expect(after.policies.find((p) => p.policyId === 'pol_vacation_senior')?.name).toBe('Senior Vacation (2027)')
    expect(impactedEmployees(sampleData, after, change)).toEqual([])
    expect(preview(sampleData, change)).toEqual([])
  })

  test('turning a policy off moves its holders to the next rule or the default', () => {
    const change = saved({ ...policy('pol_vacation_senior'), active: false })
    const after = applyChange(sampleData, change)
    const seniors = holders(sampleData, 'pol_vacation_senior')
    expect(seniors.length).toBeGreaterThan(0)
    expect(impactedEmployees(sampleData, after, change)).toEqual(seniors)
    const diffs = preview(sampleData, change)
    expect(diffs.map((d) => d.employeeId)).toEqual(seniors)
    expect(diffs.every((d) => d.switched[0]?.to.policyId === 'pol_vacation_standard')).toBe(true)
  })

  test('a new policy is added, and affects nobody until a rule or default uses it', () => {
    const change = saved({ policyId: 'pol_perk_wellness', categoryKey: 'benefit.perk', name: 'Wellness stipend', description: null, settings: { monthly: 50 }, active: true })
    const after = applyChange(sampleData, change)
    expect(after.policies).toHaveLength(sampleData.policies.length + 1)
    expect(impactedEmployees(sampleData, after, change)).toEqual([])
  })
})

describe('category_updated', () => {
  test('a new default moves the default holders only', () => {
    const change = vacationDefault('pol_vacation_senior')
    const after = applyChange(sampleData, change)
    const onDefault = holders(sampleData, 'pol_vacation_standard', 'default')
    expect(impactedEmployees(sampleData, after, change)).toEqual(onDefault)
    const diffs = preview(sampleData, change)
    expect(diffs.map((d) => d.employeeId)).toEqual(onDefault)
    expect(diffs.every((d) => d.switched[0]?.from.policyId === 'pol_vacation_standard' && d.switched[0]?.to.via === 'default')).toBe(true)
    expect(diffs.map((d) => d.employeeId)).not.toContain('emp_maya')
  })

  test('removing a default leaves those people empty in a required category', () => {
    const after = applyChange(sampleData, vacationDefault(null))
    const someone = holders(sampleData, 'pol_vacation_standard', 'default')[0]
    expect(resolveAll(after, D).find((r) => r.employeeId === someone)?.emptyCategories).toContain('time_off.vacation')
  })
})

describe('validation', () => {
  test('a default must be an active policy of the same category', () => {
    expect(validateCategoryUpdate(sampleData, vacationDefault('pol_vacation_senior'))).toEqual([])
    expect(validateCategoryUpdate(sampleData, vacationDefault('pol_sick_ca'))[0]?.message).toBe('CA Sick Leave is not a Vacation policy')
    const off = applyChange(sampleData, saved({ ...policy('pol_vacation_senior'), active: false }))
    expect(validateCategoryUpdate(off, vacationDefault('pol_vacation_senior'))[0]?.field).toBe('defaultPolicyId')
    expect(validateCategoryUpdate(sampleData, vacationDefault('pol_nope'))[0]?.message).toContain('does not exist')
  })

  test('"many" categories cannot have a default or be required', () => {
    const errors = validateCategoryUpdate(sampleData, { type: 'category_updated', categoryKey: 'app_access', defaultPolicyId: 'pol_app_slack', required: true, effectiveFrom: D })
    expect(errors.map((e) => e.field)).toEqual(['defaultPolicyId', 'required'])
  })

  test('a policy cannot be turned off while it is a default, or move category', () => {
    expect(validatePolicy(sampleData, { ...policy('pol_vacation_standard'), active: false })[0]?.message)
      .toBe('Standard Vacation is the default Vacation policy. Choose a different default first, then turn it off.')
    expect(validatePolicy(sampleData, { ...policy('pol_vacation_senior'), categoryKey: 'time_off.sick' })[0]?.field).toBe('categoryKey')
    expect(validatePolicy(sampleData, { ...policy('pol_vacation_senior'), name: ' ' })[0]?.field).toBe('name')
    expect(validatePolicy(sampleData, { ...policy('pol_vacation_senior'), active: false })).toEqual([])
  })
})

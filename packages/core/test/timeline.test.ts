import { describe, expect, test } from 'bun:test'
import type { Assignment } from '../src/index'
import { buildAssignmentTimeline, planTimelineWrites } from '../src/index'
import type { AssignmentSegment } from '../src/index'
import { SAMPLE_TODAY, sampleData } from '../src/fixtures/sample'

const store = (segments: readonly AssignmentSegment[], prefix: string): Assignment[] =>
  segments.map((s, i) => ({ ...s, assignmentId: `${prefix}${String(i).padStart(3, '0')}`, changeId: 'chg' }))

/** Apply a plan to stored rows the way the API batch does. */
function applyPlan(rows: Assignment[], plan: ReturnType<typeof planTimelineWrites>, prefix: string): Assignment[] {
  const closes = new Map(plan.close.map((c) => [c.assignmentId, c.validTo]))
  return [
    ...rows.filter((r) => !plan.remove.includes(r.assignmentId)).map((r) => (closes.has(r.assignmentId) ? { ...r, validTo: closes.get(r.assignmentId) ?? null } : r)),
    ...store(plan.open, prefix),
  ]
}

const vacation = (segments: readonly AssignmentSegment[], id: string) =>
  segments.filter((s) => s.employeeId === id && s.categoryKey === 'time_off.vacation').map((s) => [s.policyId, s.validFrom, s.validTo])

describe('buildAssignmentTimeline', () => {
  test('dated segments follow tenure, promotion and rule versions', () => {
    const t = buildAssignmentTimeline(sampleData, ['emp_james', 'emp_sofia'], '2024-01-01', '2026-12-31')
    expect(vacation(t, 'emp_james')).toEqual([
      ['pol_vacation_standard', '2024-01-01', '2025-01-01'], // no rules before 2025
      ['pol_vacation_senior', '2025-01-01', '2026-07-01'], // rule v1
      ['pol_vacation_senior', '2026-07-01', '2026-09-01'], // rule v2: same policy, new reason
      ['pol_vacation_exec', '2026-09-01', null],
    ])
    expect(vacation(t, 'emp_sofia')).toEqual([
      ['pol_vacation_standard', '2024-12-20', '2026-12-20'],
      ['pol_vacation_senior', '2026-12-20', null],
    ])
  })

  test('relocation switches pay schedule; exit closes everything', () => {
    const t = buildAssignmentTimeline(sampleData, ['emp_priya', 'emp_ben'], '2026-01-01', SAMPLE_TODAY)
    expect(t.filter((s) => s.employeeId === 'emp_priya' && s.categoryKey === 'pay_schedule').map((s) => [s.policyId, s.validFrom, s.validTo]))
      .toEqual([['pol_pay_monthly', '2026-01-01', '2026-06-01'], ['pol_pay_biweekly', '2026-06-01', null]])
    const ben = t.filter((s) => s.employeeId === 'emp_ben')
    expect(ben.length).toBeGreaterThan(5)
    expect(ben.every((s) => s.validTo !== null && s.validTo <= '2026-08-31')).toBe(true)
  })

  test('a rule change mid-segment splits it: same policy, new reason', () => {
    const t = buildAssignmentTimeline(sampleData, ['emp_priya'], '2026-01-01', SAMPLE_TODAY)
    const senior = t.filter((s) => s.policyId === 'pol_vacation_senior')
    expect(senior).toMatchObject([{ validFrom: '2026-07-01', ruleId: 'rule_senior_vacation_v2', validTo: null }])
    expect(t.find((s) => s.policyId === 'pol_app_notion_ai')?.validFrom).toBe('2026-11-01')
  })
})

describe('planTimelineWrites', () => {
  const ids = ['emp_priya', 'emp_sofia', 'emp_ben']
  const initial = buildAssignmentTimeline(sampleData, ids, '2026-01-01', SAMPLE_TODAY)

  test('from empty, opens every segment; a second run is empty', () => {
    const plan = planTimelineWrites([], initial, '2026-01-01')
    expect(plan.open).toEqual(initial)
    const stored = applyPlan([], plan, 'a')
    expect(planTimelineWrites(stored, initial, '2026-01-01')).toEqual({ close: [], remove: [], open: [] })
  })

  test('replanning from a later date keeps continuing rows, closes ended ones, removes replanned ones', () => {
    const stored = store(initial, 'a')
    const later = buildAssignmentTimeline(sampleData, ids, '2026-12-01', '2026-12-31')
    const plan = planTimelineWrites(stored, later, '2026-12-01')
    // Sofia's Standard Vacation continues until 2026-12-20: its open row is closed there, Senior opens.
    const sofiaStandard = stored.find((a) => a.employeeId === 'emp_sofia' && a.policyId === 'pol_vacation_standard')
    expect(plan.close).toContainEqual({ assignmentId: sofiaStandard?.assignmentId ?? '', validTo: '2026-12-20' })
    expect(plan.open.map((o) => [o.employeeId, o.policyId, o.validFrom])).toEqual([['emp_sofia', 'pol_vacation_senior', '2026-12-20']])
    expect(plan.remove).toEqual([])
    const next = applyPlan(stored, plan, 'b')
    expect(planTimelineWrites(next, later, '2026-12-01')).toEqual({ close: [], remove: [], open: [] })
  })

  test('rows starting on or after `from` that no longer match are removed', () => {
    const stray: Assignment = { ...initial[0]!, assignmentId: 'stray', changeId: 'chg', policyId: 'pol_app_salesforce', validFrom: '2026-12-05' }
    const plan = planTimelineWrites([...store(initial, 'a'), stray], initial.filter((s) => s.validFrom >= '2026-12-01' || s.validTo === null), '2026-12-01')
    expect(plan.remove).toContain('stray')
  })

  test('a row spanning `from` that is no longer given is closed at `from`', () => {
    const t = buildAssignmentTimeline(sampleData, ['emp_ben'], '2026-08-01', '2026-08-30')
    const stored = store(t, 'a')
    const replanned = buildAssignmentTimeline(sampleData, ['emp_ben'], '2026-08-31', SAMPLE_TODAY)
    expect(replanned).toEqual([])
    const plan = planTimelineWrites(stored, replanned, '2026-08-31')
    expect(plan.close).toHaveLength(stored.length)
    expect(plan.close.every((c) => c.validTo === '2026-08-31')).toBe(true)
  })
})

import { describe, expect, test } from 'bun:test'
import type { Assignment } from '../src/index'
import { planAssignmentWrites, resolve, resolveAll } from '../src/index'
import { SAMPLE_TODAY, sampleData } from '../src/fixtures/sample'
import { applyPlan } from './helpers'

const empty = { close: [], open: [] }

describe('planAssignmentWrites', () => {
  test('opens everything from scratch, then is idempotent', () => {
    const results = resolveAll(sampleData, SAMPLE_TODAY)
    const plan = planAssignmentWrites([], results, SAMPLE_TODAY)
    expect(plan.close).toEqual([])
    expect(plan.open).toHaveLength(results.reduce((n, r) => n + r.policies.length, 0))
    expect(plan.open[0]).toMatchObject({ employeeId: 'emp_arjun', validFrom: SAMPLE_TODAY, validTo: null })
    const stored = applyPlan([], plan, 'chg_1')
    expect(planAssignmentWrites(stored, results, SAMPLE_TODAY)).toEqual(empty)
  })

  test('crossing a tenure threshold closes the old policy and opens the new one', () => {
    const stored = applyPlan([], planAssignmentWrites([], resolve(sampleData, ['emp_sofia'], SAMPLE_TODAY), SAMPLE_TODAY), 'chg_1')
    const plan = planAssignmentWrites(stored, resolve(sampleData, ['emp_sofia'], '2026-12-20'), '2026-12-20')
    const standard = stored.find((a) => a.policyId === 'pol_vacation_standard')
    expect(plan.close).toEqual([{ assignmentId: standard?.assignmentId ?? '', validTo: '2026-12-20' }])
    expect(plan.open).toMatchObject([{ policyId: 'pol_vacation_senior', via: 'rule', ruleId: 'rule_senior_vacation_v2', validFrom: '2026-12-20' }])
    expect(plan.open[0]?.reason).toBe('Senior Vacation, from rule "Senior Vacation" (v2, priority 20).')
    const next = applyPlan(stored, plan, 'chg_2')
    expect(planAssignmentWrites(next, resolve(sampleData, ['emp_sofia'], '2026-12-20'), '2026-12-20')).toEqual(empty)
  })

  test('same policy for a new reason is closed and reopened', () => {
    const old: Assignment = {
      assignmentId: 'asg_1', employeeId: 'emp_arjun', policyId: 'pol_pay_monthly', categoryKey: 'pay_schedule',
      validFrom: '2025-04-14', validTo: null, via: 'rule', ruleId: 'rule_global_monthly_v1', reason: 'old', changeId: 'chg_0',
    }
    const plan = planAssignmentWrites([old], resolve(sampleData, ['emp_arjun'], SAMPLE_TODAY), SAMPLE_TODAY)
    expect(plan.close).toContainEqual({ assignmentId: 'asg_1', validTo: SAMPLE_TODAY })
    expect(plan.open.find((o) => o.policyId === 'pol_pay_monthly')).toMatchObject({ via: 'override', ruleId: 'rule_arjun_monthly_v1' })
  })

  test('leaving closes everything; past assignments and other employees are untouched', () => {
    const stored = applyPlan([], planAssignmentWrites([], resolve(sampleData, ['emp_ben', 'emp_tom'], '2026-08-30'), '2026-08-30'), 'chg_1')
    const plan = planAssignmentWrites(stored, resolve(sampleData, ['emp_ben'], '2026-08-31'), '2026-08-31')
    expect(plan.open).toEqual([])
    expect(plan.close.map((c) => c.assignmentId).sort()).toEqual(stored.filter((a) => a.employeeId === 'emp_ben').map((a) => a.assignmentId).sort())
    const closedLongAgo = stored.map((a) => ({ ...a, validTo: '2026-01-01' }))
    expect(planAssignmentWrites(closedLongAgo, resolve(sampleData, ['emp_ben'], '2026-08-31'), '2026-08-31')).toEqual(empty)
  })
})

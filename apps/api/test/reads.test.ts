import { describe, expect, test } from 'bun:test'
import type { Explanation, ResolveResult } from '@hr/core'
import { testApp } from './helpers'

describe('read endpoints', () => {
  test('/health reports today', async () => {
    const { call } = await testApp()
    expect(await call('GET', '/health')).toEqual({ status: 200, body: { ok: true, name: 'Precept', today: '2026-12-10' } })
  })

  test("Priya's policies differ between February and December", async () => {
    const { call } = await testApp()
    const feb = await call<ResolveResult>('GET', '/employees/emp_priya/policies?date=2026-02-01')
    const dec = await call<ResolveResult>('GET', '/employees/emp_priya/policies?date=2026-12-10')
    const pay = (r: ResolveResult) => r.policies.find((p) => p.categoryKey === 'pay_schedule')?.policyName
    expect([pay(feb.body), pay(dec.body)]).toEqual(['Monthly', 'Bi-weekly US'])
    expect((await call<ResolveResult>('GET', '/employees/emp_priya/policies')).body.date).toBe('2026-12-10')
  })

  test('explain returns rule checks', async () => {
    const { call } = await testApp()
    const { status, body } = await call<Explanation>('GET', '/employees/emp_arjun/policies/pol_app_github/explain')
    expect(status).toBe(200)
    expect(body.summary).toContain('Blocked by rule "No GitHub for contractors"')
    expect(body.ruleChecks.map((c) => c.outcome)).toEqual(['blocking', 'blocked'])
    expect(body.ruleChecks[0]?.checks[0]?.text).toBe('Employment type is contractor (actual: contractor)')
  })

  test('employees list, record history and stored assignments', async () => {
    const { call } = await testApp()
    const list = await call<{ employeeId: string; employed: boolean; status: string }[]>('GET', '/employees?date=2026-12-10')
    expect(list.body).toHaveLength(13)
    expect(list.body.find((e) => e.employeeId === 'emp_zoe')).toMatchObject({ employed: false, status: 'pre_hire' })
    const priya = await call<{ record: { workCity: string }; history: unknown[] }>('GET', '/employees/emp_priya?date=2026-02-01')
    expect(priya.body.record.workCity).toBe('Mumbai')
    expect(priya.body.history).toHaveLength(2)
    const stored = await call<{ policyName: string; validTo: string | null }[]>('GET', '/employees/emp_priya/assignments')
    expect(stored.body.find((a) => a.policyName === 'Monthly')?.validTo).toBe('2026-06-01')
  })

  test('rules come grouped with readable conditions, overrides first', async () => {
    const { call } = await testApp()
    const { body } = await call<{ categoryKey: string; rules: { name: string; isOverride: boolean; conditionText: string; matchCount: number }[] }[]>('GET', '/rules?category=pay_schedule')
    expect(body).toHaveLength(1)
    expect(body[0]?.rules.map((r) => [r.name, r.conditionText, r.matchCount])).toEqual([
      ['Always pay Arjun monthly', 'Employee is one of: Arjun Mehta', 1],
      ['Global employees paid monthly', 'Work country is not US', 0],
    ])
    const versions = await call<{ version: number; conditionText: string }[]>('GET', '/rules/senior_vacation')
    expect(versions.body.map((v) => [v.version, v.conditionText])).toEqual([[2, 'Tenure (years) is at least 2'], [1, 'Tenure (years) is at least 3']])
  })

  test('categories, groups, members, meta', async () => {
    const { call } = await testApp()
    const cats = await call<{ categoryKey: string; policies: { policyId: string; assignees: number }[] }[]>('GET', '/categories')
    expect(cats.body.find((c) => c.categoryKey === 'app_access')?.policies.find((p) => p.policyId === 'pol_app_slack')?.assignees).toBe(11)
    const groups = await call<{ groupId: string; memberCount: number }[]>('GET', '/groups')
    expect(groups.body.map((g) => [g.groupId, g.memberCount])).toEqual([['california-hourly', 1], ['engineering-leads', 1], ['pilot-program', 2]])
    expect((await call('GET', '/groups/pilot-program/members')).body).toEqual([
      { employeeId: 'emp_daniel', name: 'Daniel Kim', via: 'picked' }, { employeeId: 'emp_priya', name: 'Priya Sharma', via: 'picked' },
    ])
    const attrs = await call<{ key: string }[]>('GET', '/meta/attributes')
    expect(attrs.body.map((a) => a.key)).toContain('tenureYears')
    expect((await call<{ key: string }[]>('GET', '/meta/operators')).body).toHaveLength(10)
  })

  test('errors use one shape: 400 validation, 404 not found', async () => {
    const { call } = await testApp()
    const bad = await call<{ error: { code: string; details: unknown[] } }>('GET', '/employees?date=2026-13-01')
    expect(bad.status).toBe(400)
    expect(bad.body.error.code).toBe('invalid_request')
    expect(bad.body.error.details.length).toBeGreaterThan(0)
    expect(await call('GET', '/employees/emp_nobody/policies')).toEqual({ status: 404, body: { error: { code: 'not_found', message: 'Employee "emp_nobody" not found' } } })
    expect((await call('GET', '/nope')).status).toBe(404)
  })
})

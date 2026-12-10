import { describe, expect, test } from 'bun:test'
import { testApp } from './helpers'

interface Writes { opened: { employeeId: string; policyId: string; via: string }[]; closed: { employeeId: string; policyId: string }[]; removed: unknown[] }
interface WriteResult { change: { changeId: string; objectType: string; objectId: string; action: string }; writes: Writes }
interface ErrorBody { error: { code: string; message: string; details?: { field: string; message: string }[] } }
interface Check { key: string; ok: boolean; title: string; detail: string }
interface Status { ok: boolean; checks: Check[]; peopleMissingPolicies: { employeeId: string; categories: string[] }[]; unusedPolicies: { policyId: string }[] }
interface Category { categoryKey: string; defaultPolicyId: string | null; required: boolean; policies: { policyId: string; name: string; active: boolean; settings: Record<string, unknown> }[] }

describe('policies and categories', () => {
  test('creating a policy and editing its settings are logged but move nobody', async () => {
    const { call } = await testApp()
    const created = await call<WriteResult>('POST', '/policies', { policy: { categoryKey: 'benefit.perk', name: 'Wellness stipend', settings: { monthly: 50, taxable: true } } })
    expect(created.status).toBe(201)
    expect(created.body.change).toMatchObject({ objectType: 'policy', action: 'created' })
    expect(created.body.writes.opened).toEqual([])
    const id = created.body.change.objectId
    const edited = await call<WriteResult>('PATCH', `/policies/${id}`, { settings: { monthly: 75, taxable: true }, description: 'Gym, yoga or therapy' })
    expect(edited.body.change.action).toBe('updated')
    const cats = await call<Category[]>('GET', '/categories')
    const perk = cats.body.find((c) => c.categoryKey === 'benefit.perk')?.policies.find((p) => p.policyId === id)
    expect(perk?.settings).toEqual({ monthly: 75, taxable: true })
    expect((await call('PATCH', '/policies/pol_nope', { name: 'x' })).status).toBe(404)
  })

  test('turning a policy off moves its holders, linked to the change', async () => {
    const { call } = await testApp()
    const res = await call<WriteResult>('PATCH', '/policies/pol_vacation_senior', { active: false })
    expect(res.status).toBe(200)
    expect(res.body.writes.closed.every((c) => c.policyId === 'pol_vacation_senior')).toBe(true)
    expect(res.body.writes.closed.length).toBeGreaterThan(0)
    expect(res.body.writes.opened.every((o) => o.policyId === 'pol_vacation_standard' && o.via === 'default')).toBe(true)
    const effects = await call<{ causedBy: string }[]>('GET', `/changes/${res.body.change.changeId}/effects`)
    expect(effects.body.length).toBe(res.body.writes.closed.length + res.body.writes.opened.length + res.body.writes.removed.length)
  })

  test('a policy that is a default cannot be turned off; future dates are refused', async () => {
    const { call } = await testApp()
    const res = await call<ErrorBody>('PATCH', '/policies/pol_vacation_standard', { active: false })
    expect(res.status).toBe(400)
    expect(res.body.error.details?.[0]?.message).toBe('Standard Vacation is the default Vacation policy. Choose a different default first, then turn it off.')
    expect((await call('PATCH', '/policies/pol_vacation_senior', { active: false, effectiveFrom: '2027-01-01' })).status).toBe(400)
  })

  test('changing a default moves only the people on the default; preview first writes nothing', async () => {
    const { call, repo } = await testApp()
    const counts = await repo.tableCounts()
    const preview = await call<{ employeeId: string; switched: { to: { policyId: string } }[] }[]>('POST', '/preview', {
      change: { type: 'category_updated', categoryKey: 'time_off.vacation', defaultPolicyId: 'pol_vacation_senior', required: true, effectiveFrom: '2026-12-10' },
    })
    expect(await repo.tableCounts()).toEqual(counts)
    const res = await call<WriteResult>('PATCH', '/categories/time_off.vacation', { defaultPolicyId: 'pol_vacation_senior' })
    expect(res.body.change.objectId).toBe('category:time_off.vacation')
    expect(res.body.writes.opened.map((o) => o.employeeId).sort()).toEqual(preview.body.map((d) => d.employeeId).sort())
    expect(res.body.writes.opened.map((o) => o.employeeId)).not.toContain('emp_maya')
    const bad = await call<ErrorBody>('PATCH', '/categories/app_access', { required: true })
    expect(bad.status).toBe(400)
    expect(bad.body.error.details?.[0]?.field).toBe('required')
  })
})

describe('GET /setup/status', () => {
  test('all four checks, and what fails when a default is removed', async () => {
    const { call } = await testApp()
    const first = await call<Status>('GET', '/setup/status')
    expect(first.body.checks.map((c) => c.key)).toEqual(['defaults', 'coverage', 'policies_used', 'daily_update'])
    expect(first.body.checks.find((c) => c.key === 'defaults')?.ok).toBe(true)
    expect(first.body.checks.find((c) => c.key === 'coverage')?.ok).toBe(true)
    expect(first.body.checks.find((c) => c.key === 'daily_update')?.ok).toBe(false)

    await call('POST', '/jobs/daily/run')
    await call('PATCH', '/categories/time_off.vacation', { defaultPolicyId: null })
    const after = await call<Status>('GET', '/setup/status')
    const by = (k: string) => after.body.checks.find((c) => c.key === k)
    expect(by('daily_update')?.ok).toBe(true)
    expect(by('defaults')).toMatchObject({ ok: false, detail: 'Missing a default: Vacation' })
    expect(by('coverage')?.ok).toBe(false)
    expect(after.body.peopleMissingPolicies[0]?.categories).toEqual(['Vacation'])
    expect(after.body.unusedPolicies.map((p) => p.policyId)).toContain('pol_vacation_standard')
  })
})

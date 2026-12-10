import { describe, expect, test } from 'bun:test'
import type { AssignmentDiff, ChangeLogEntry, ResolveResult } from '@hr/core'
import { testApp } from './helpers'

interface WriteResult {
  change: ChangeLogEntry
  diffs: AssignmentDiff[]
  writes: { opened: { employeeId: string; policyId: string; validFrom: string }[]; closed: { policyId: string }[]; removed: unknown[] }
}

const relocate = { changes: { workState: 'CA', workCity: 'Los Angeles', homeState: 'CA', changeNote: 'Relocated to LA' }, effectiveFrom: '2026-12-01' }

describe('write path', () => {
  test('/preview writes nothing', async () => {
    const { call, repo } = await testApp()
    const before = await repo.tableCounts()
    const { status, body } = await call<AssignmentDiff[]>('POST', '/preview', { change: { type: 'employee_updated', employeeId: 'emp_sofia', ...relocate } })
    expect(status).toBe(200)
    expect(body[0]?.employeeId).toBe('emp_sofia')
    expect(await repo.tableCounts()).toEqual(before)
  })

  test('PATCH relocating an employee writes the change and caused assignment changes', async () => {
    const { call, repo } = await testApp()
    const before = await repo.tableCounts()
    const { status, body } = await call<WriteResult>('PATCH', '/employees/emp_sofia', relocate)
    expect(status).toBe(200)
    expect(body.change).toMatchObject({ objectType: 'employee', objectId: 'emp_sofia', action: 'updated', actorId: 'usr_hr', causedBy: null })
    expect(body.writes.opened.map((o) => o.policyId).sort()).toEqual(['pol_ack_ca_meal', 'pol_sick_ca', 'pol_training_ca_resident'])
    expect(body.writes.closed.map((c) => c.policyId)).toEqual(['pol_sick_standard'])

    const after = await repo.tableCounts()
    expect(after.employees).toBe(before.employees + 1) // record split at 2026-12-01
    expect(after.change_log).toBe(before.change_log + 1 + 4)

    const effects = await call<ChangeLogEntry[]>('GET', `/changes/${body.change.changeId}/effects`)
    expect(effects.body).toHaveLength(4)
    expect(effects.body.every((e) => e.causedBy === body.change.changeId && e.objectType === 'assignment')).toBe(true)
    expect(effects.body.map((e) => e.action).sort()).toEqual(['assigned', 'assigned', 'assigned', 'unassigned'])

    const log = await call<{ entries: ChangeLogEntry[] }>('GET', '/changes?objectType=employee&objectId=emp_sofia')
    expect(log.body.entries[0]?.changeId).toBe(body.change.changeId)
    const policies = await call<ResolveResult>('GET', '/employees/emp_sofia/policies')
    expect(policies.body.policies.some((p) => p.policyId === 'pol_sick_ca')).toBe(true)
  })

  test('PATCH only changes the fields it names', async () => {
    const { call } = await testApp()
    await call('PATCH', '/employees/emp_sofia', { changes: { workState: 'CA' }, effectiveFrom: '2026-12-01' })
    const { body } = await call<{ record: { managerId: string | null; workCity: string | null; homeState: string | null; workState: string } }>('GET', '/employees/emp_sofia')
    expect(body.record).toMatchObject({ workState: 'CA', managerId: 'emp_james', workCity: 'Austin', homeState: 'TX' })
  })

  test('repeating the same PATCH changes no assignments', async () => {
    const { call } = await testApp()
    await call('PATCH', '/employees/emp_sofia', relocate)
    const again = await call<WriteResult>('PATCH', '/employees/emp_sofia', relocate)
    expect(again.status).toBe(200)
    expect(again.body.writes).toEqual({ opened: [], closed: [], removed: [] })
    expect(again.body.diffs).toEqual([])
  })

  test('back-dating before a later record is a 409', async () => {
    const { call } = await testApp()
    const res = await call<{ error: { code: string } }>('PATCH', '/employees/emp_priya', { changes: { level: 'IC4' }, effectiveFrom: '2026-05-01' })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('conflict')
  })

  test('POST /rules with a duplicate priority is a 400 with details', async () => {
    const { call } = await testApp()
    const res = await call<{ error: { code: string; details: { field: string; message: string }[] } }>('POST', '/rules', { rule: {
      name: 'Design gets GitHub', policyId: 'pol_app_github', priority: 10,
      condition: { attribute: 'department', operator: 'eq', value: 'Design' }, validFrom: '2026-12-10',
    } })
    expect(res.status).toBe(400)
    expect(res.body.error.details).toEqual([expect.objectContaining({ field: 'priority' })])
  })

  test('a draft rule changes no assignments, but /preview shows its impact', async () => {
    const { call, repo } = await testApp()
    const rule = { name: 'Notion AI for Engineering', policyId: 'pol_app_notion_ai', priority: 60,
      condition: { attribute: 'department', operator: 'eq', value: 'Engineering' }, validFrom: '2026-12-10', status: 'draft' }
    const before = await repo.tableCounts()
    const saved = await call<WriteResult>('POST', '/rules', { rule })
    expect(saved.status).toBe(201)
    expect(saved.body.writes).toEqual({ opened: [], closed: [], removed: [] })
    const after = await repo.tableCounts()
    expect(after.assignments).toBe(before.assignments)
    expect(after.rules).toBe(before.rules + 1)

    const preview = await call<AssignmentDiff[]>('POST', '/preview', { change: { type: 'rule_saved', rule: {
      ...rule, ruleKey: saved.body.change.objectId, ruleId: 'rule_preview_v2', version: 2, createdBy: 'usr_hr', createdAt: '2026-12-10T00:00:00Z',
    } } })
    expect(preview.body.map((d) => [d.employeeId, d.gained.map((g) => g.policyName)])).toEqual([
      ['emp_arjun', ['Notion AI']], ['emp_wei', ['Notion AI']],
    ])
  })

  test('activating a rule assigns it from its start date', async () => {
    const { call } = await testApp()
    const res = await call<WriteResult>('POST', '/rules', { rule: {
      name: 'Notion AI for Engineering', policyId: 'pol_app_notion_ai', priority: 60,
      condition: { attribute: 'department', operator: 'eq', value: 'Engineering' }, validFrom: '2026-12-01',
    } })
    expect(res.status).toBe(201)
    expect(res.body.change).toMatchObject({ objectType: 'rule', action: 'created' })
    expect(res.body.change.objectId).toMatch(/^rule_[a-z0-9]+$/)
    expect(res.body.writes.opened.map((o) => o.policyId)).toEqual(['pol_app_notion_ai', 'pol_app_notion_ai'])
  })

  test('onboarding a future hire writes the record now and assignments later', async () => {
    const { call } = await testApp()
    const employee = {
      employeeId: 'emp_ola', validFrom: '2026-12-10', name: 'Ola Nordmann', email: 'ola@foresight.example', joinDate: '2027-02-01',
      status: 'pre_hire', title: 'Analyst', level: 'IC2', department: 'Finance', employmentType: 'full_time', payType: 'salaried',
      legalEntity: 'Foresight Inc.', managerId: 'emp_tom', workCountry: 'US', workState: 'IL', workCity: 'Chicago',
      workArrangement: 'onsite', homeCountry: 'US', homeState: 'IL',
    }
    const res = await call<WriteResult>('POST', '/employees', { employee })
    expect(res.status).toBe(201)
    expect(res.body.writes.opened).toEqual([])
    expect(res.body.diffs.find((d) => d.employeeId === 'emp_ola')?.gained.length).toBeGreaterThan(10)
    expect((await call('POST', '/employees', { employee })).status).toBe(409)
  })

  test('onboarding checks for duplicates by email, and allows two people with the same name', async () => {
    const { call } = await testApp()
    const employee = {
      employeeId: 'emp_ola', validFrom: '2026-12-10', name: 'Ola Nordmann', email: 'ola@foresight.example', joinDate: '2026-12-10',
      status: 'active', title: 'Analyst', level: 'IC2', department: 'Finance', employmentType: 'full_time', payType: 'salaried',
      legalEntity: 'Foresight Inc.', managerId: null, workCountry: 'US', workState: 'IL', workCity: 'Chicago',
      workArrangement: 'onsite', homeCountry: 'US', homeState: 'IL',
    }
    expect((await call('POST', '/employees', { employee })).status).toBe(201)

    const again = await call<{ error: { message: string; details: { field: string }[] } }>('POST', '/employees', { employee: { ...employee, employeeId: 'emp_ola_2', email: 'OLA@foresight.example' } })
    expect(again.status).toBe(409)
    expect(again.body.error.message).toBe('Ola Nordmann already exists, with the email ola@foresight.example. Edit their record instead of adding them again.')
    expect(again.body.error.details[0]?.field).toBe('email')

    const taken = await call<{ error: { message: string } }>('POST', '/employees', { employee: { ...employee, employeeId: 'emp_kari', name: 'Kari Nordmann' } })
    expect(taken.body.error.message).toBe('The email ola@foresight.example already belongs to Ola Nordmann. Each employee needs their own work email.')

    const namesake = await call('POST', '/employees', { employee: { ...employee, employeeId: 'emp_ola_2', email: 'ola.n@foresight.example' } })
    expect(namesake.status).toBe(201)
  })

  test('group picks go through the same write path', async () => {
    const { call } = await testApp()
    const res = await call<WriteResult>('POST', '/groups/pilot-program/picks', { include: ['emp_tom'], effectiveFrom: '2026-12-10' })
    expect(res.status).toBe(200)
    expect(res.body.writes.opened.map((o) => o.policyId)).toEqual(['pol_app_notion_ai'])
  })
})

describe('/reconcile/time', () => {
  test('records the tenure switches when today is 2026-12-20', async () => {
    const { call } = await testApp('2026-12-20')
    const res = await call<{ triggers: { date: string; reason: string }[]; change: ChangeLogEntry; writes: WriteResult['writes'] }>(
      'POST', '/reconcile/time', { from: '2026-12-10', to: '2026-12-20' })
    expect(res.status).toBe(200)
    expect(res.body.triggers.map((t) => t.date)).toContain('2026-12-15')
    expect(res.body.writes.opened.map((o) => [o.employeeId, o.policyId, o.validFrom])).toEqual([
      ['emp_sofia', 'pol_vacation_senior', '2026-12-20'],
      ['emp_tom', 'pol_401k_enhanced', '2026-12-15'],
    ])
    expect(res.body.change.actorId).toBe('system')
    const again = await call<{ writes: WriteResult['writes'] }>('POST', '/reconcile/time', { from: '2026-12-10', to: '2026-12-20' })
    expect(again.body.writes).toEqual({ opened: [], closed: [], removed: [] })
  })

  test('never writes past today', async () => {
    const { call } = await testApp('2026-12-10')
    const res = await call<{ triggers: unknown[]; writes: WriteResult['writes'] }>('POST', '/reconcile/time', { from: '2026-12-10', to: '2026-12-20' })
    expect(res.body.triggers.length).toBeGreaterThan(0)
    expect(res.body.writes.opened).toEqual([])
  })
})

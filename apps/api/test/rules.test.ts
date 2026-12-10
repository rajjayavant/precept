import { describe, expect, test } from 'bun:test'
import { testApp } from './helpers'

interface WriteResult { change: { changeId: string; objectId: string; action: string }; writes: { opened: { employeeId: string; policyId: string }[]; closed: { employeeId: string; policyId: string }[]; removed: unknown[] } }
interface Version { ruleKey: string; ruleId: string; version: number; status: string; priority: number; validFrom: string; validTo: string | null; createdByName: string }

const base = { name: 'Notion AI for Engineering', policyId: 'pol_app_notion_ai', priority: 60, condition: { attribute: 'department', operator: 'eq', value: 'Engineering' }, validFrom: '2026-12-10' }

describe('rule keys and versions', () => {
  test('without a ruleKey every save is a new rule, even with the same name', async () => {
    const { call } = await testApp()
    const a = await call<WriteResult>('POST', '/rules', { rule: base })
    const b = await call<WriteResult>('POST', '/rules', { rule: { ...base, priority: 61 } })
    expect(a.status).toBe(201)
    expect(b.status).toBe(201)
    expect(a.body.change.objectId).not.toBe(b.body.change.objectId)
    expect(a.body.change.action).toBe('created')
    expect(b.body.change.action).toBe('created')
  })

  test('with a ruleKey it saves the next version; an unknown key is a 404', async () => {
    const { call } = await testApp()
    const res = await call<WriteResult>('POST', '/rules', { rule: { ...base, ruleKey: 'senior_vacation', name: 'Senior Vacation', policyId: 'pol_vacation_senior', priority: 20, condition: { attribute: 'tenureYears', operator: 'gte', value: 1 }, validFrom: '2026-12-10' } })
    expect(res.status).toBe(201)
    expect(res.body.change.action).toBe('updated')
    const versions = await call<Version[]>('GET', '/rules/senior_vacation')
    expect(versions.body.map((v) => [v.version, v.validFrom, v.validTo])).toEqual([[3, '2026-12-10', null], [2, '2026-07-01', '2026-12-10'], [1, '2025-01-01', '2026-07-01']])
    expect(versions.body[0]?.createdByName).toBe('Hannah Lee')
    expect((await call('POST', '/rules', { rule: { ...base, ruleKey: 'no_such_rule' } })).status).toBe(404)
  })

  test('a draft is replaced in place, activated as that version, or discarded', async () => {
    const { call } = await testApp()
    const created = await call<WriteResult>('POST', '/rules', { rule: { ...base, status: 'draft' } })
    const key = created.body.change.objectId
    await call('POST', '/rules', { rule: { ...base, ruleKey: key, priority: 62, status: 'draft' } })
    let versions = (await call<Version[]>('GET', `/rules/${key}`)).body
    expect(versions.map((v) => [v.version, v.status, v.priority])).toEqual([[1, 'draft', 62]])

    const activated = await call<WriteResult>('POST', '/rules', { rule: { ...base, ruleKey: key, priority: 62, status: 'active' } })
    expect(activated.body.writes.opened.map((o) => o.employeeId).sort()).toEqual(['emp_arjun', 'emp_wei'])
    versions = (await call<Version[]>('GET', `/rules/${key}`)).body
    expect(versions.map((v) => [v.version, v.status])).toEqual([[1, 'active']])

    await call('POST', '/rules', { rule: { ...base, ruleKey: key, priority: 63, status: 'draft' } })
    const discard = await call<WriteResult>('POST', `/rules/${key}/discard-draft`, {})
    expect(discard.status).toBe(200)
    expect(discard.body.change.action).toBe('ended')
    expect((await call<Version[]>('GET', `/rules/${key}`)).body.map((v) => v.status)).toEqual(['active'])
    expect((await call('POST', `/rules/${key}/discard-draft`, {})).status).toBe(404)
  })

  test('ending a rule moves its people to the next rule or the default', async () => {
    const { call } = await testApp()
    const res = await call<WriteResult>('POST', '/rules/exec_vacation/end', { effectiveFrom: '2026-12-10' })
    expect(res.status).toBe(200)
    expect(res.body.writes.opened.map((o) => [o.employeeId, o.policyId]).sort()).toEqual([['emp_james', 'pol_vacation_senior'], ['emp_maya', 'pol_vacation_senior']])
  })
})

describe('POST /rules/reorder', () => {
  const body = { categoryKey: 'time_off.vacation', isOverride: false, order: ['senior_vacation', 'exec_vacation'], effectiveFrom: '2026-12-10' }

  test('writes new versions and the assignment switches, all linked to one change', async () => {
    const { call } = await testApp()
    const preview = await call<{ employeeId: string }[]>('POST', '/preview', { change: { type: 'rules_reordered', ...body } })
    const res = await call<WriteResult>('POST', '/rules/reorder', body)
    expect(res.status).toBe(200)
    expect(res.body.change.objectId).toBe('order:time_off.vacation:rules')
    // Maya and James switch from Exec to Senior Vacation. Everyone else on Senior Vacation is
    // reopened too, because they now hold it through version 3 (the audit trail shows the new reason).
    const closedExec = res.body.writes.closed.filter((c) => c.policyId === 'pol_vacation_exec').map((c) => c.employeeId).sort()
    expect(closedExec).toEqual(['emp_james', 'emp_maya'])
    expect(res.body.writes.opened.every((o) => o.policyId === 'pol_vacation_senior')).toBe(true)
    expect(res.body.writes.opened.map((o) => o.employeeId)).toContain('emp_maya')
    expect(preview.body.map((d) => d.employeeId).sort()).toEqual(['emp_james', 'emp_maya'])
    const versions = await call<Version[]>('GET', '/rules/senior_vacation')
    expect(versions.body[0]).toMatchObject({ version: 3, priority: 10, validFrom: '2026-12-10' })
    const effects = await call<{ objectType: string; causedBy: string }[]>('GET', `/changes/${res.body.change.changeId}/effects`)
    expect(effects.body.length).toBe(res.body.writes.opened.length + res.body.writes.closed.length + res.body.writes.removed.length)
    expect(effects.body.every((e) => e.objectType === 'assignment')).toBe(true)
    const again = await call<WriteResult>('POST', '/rules/reorder', body)
    expect(again.body.writes.opened).toEqual([])
  })

  test('an incomplete order is a 400 with details', async () => {
    const { call } = await testApp()
    const res = await call<{ error: { details: { message: string }[] } }>('POST', '/rules/reorder', { ...body, order: ['senior_vacation'] })
    expect(res.status).toBe(400)
    expect(res.body.error.details[0]?.message).toBe('"Execs get Exec Vacation" is missing from the new order')
  })
})

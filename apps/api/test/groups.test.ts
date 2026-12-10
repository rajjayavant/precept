import { describe, expect, test } from 'bun:test'
import { testApp } from './helpers'

interface WriteResult { change: { changeId: string; objectId: string }; writes: { opened: { employeeId: string; policyId: string }[]; closed: unknown[]; removed: unknown[] } }
interface GroupDetail {
  record: { groupId: string; name: string; conditionText: string | null }
  mode: string; memberCount: number
  picks: { employeeId: string; mode: string; validFrom: string }[]
  usedByRules: { ruleKey: string; policyName: string }[]
}

describe('groups', () => {
  test('detail: record, picks, member count and the rules that use it', async () => {
    const { call } = await testApp()
    const res = await call<GroupDetail>('GET', '/groups/pilot-program')
    expect(res.status).toBe(200)
    expect(res.body.record.name).toBe('Pilot program')
    expect(res.body.mode).toBe('picked')
    expect(res.body.picks.map((p) => p.employeeId).sort()).toEqual(['emp_daniel', 'emp_priya'])
    expect(res.body.usedByRules.map((r) => r.policyName)).toEqual(['Notion AI'])
    expect((await call<GroupDetail>('GET', '/groups/engineering-leads')).body.mode).toBe('both')
    expect((await call('GET', '/groups/nope')).status).toBe(404)
  })

  test('creating a group without an id generates one, and its picks change assignments', async () => {
    const { call } = await testApp()
    const group = { name: 'Notion pilot wave 2', validFrom: '2026-12-10', condition: null }
    const res = await call<WriteResult>('POST', '/groups', { group, include: ['emp_tom'] })
    expect(res.status).toBe(201)
    expect(res.body.change.objectId).toMatch(/^grp_/)
    const detail = await call<GroupDetail>('GET', `/groups/${res.body.change.objectId}`)
    expect(detail.body.memberCount).toBe(1)
  })

  test('a new group needs a condition or a pick; a named id must exist; cycles are explained', async () => {
    const { call } = await testApp()
    const empty = await call<{ error: { details: { message: string }[] } }>('POST', '/groups', { group: { name: 'Empty', validFrom: '2026-12-10', condition: null } })
    expect(empty.status).toBe(400)
    expect(empty.body.error.details[0]?.message).toBe('Add a condition or pick at least one person')
    expect((await call('POST', '/groups', { group: { groupId: 'missing', name: 'X', validFrom: '2026-12-10', condition: { all: [] } } })).status).toBe(404)

    const made = await call<WriteResult>('POST', '/groups', { group: { name: 'Leads club', validFrom: '2026-12-10', condition: { inGroup: 'engineering-leads' } } })
    const loop = await call<{ error: { details: { message: string }[] } }>('POST', '/groups', {
      group: { groupId: 'engineering-leads', name: 'Engineering leads', validFrom: '2026-12-10', condition: { inGroup: made.body.change.objectId } },
    })
    expect(loop.status).toBe(400)
    expect(loop.body.error.details[0]?.message).toContain(`This group can't include "Leads club", because that group already includes this one`)
  })

  test('picks change membership and assignments, linked to one change', async () => {
    const { call } = await testApp()
    const res = await call<WriteResult>('POST', '/groups/pilot-program/picks', { include: ['emp_sofia'], effectiveFrom: '2026-12-10' })
    expect(res.body.writes.opened.map((o) => [o.employeeId, o.policyId])).toEqual([['emp_sofia', 'pol_app_notion_ai']])
    const effects = await call<{ objectType: string }[]>('GET', `/changes/${res.body.change.changeId}/effects`)
    expect(effects.body.map((e) => e.objectType)).toEqual(['assignment'])
    const members = await call<{ employeeId: string; via: string }[]>('GET', '/groups/pilot-program/members')
    expect(members.body.find((m) => m.employeeId === 'emp_sofia')?.via).toBe('picked')
  })
})

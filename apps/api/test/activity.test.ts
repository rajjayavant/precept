import { describe, expect, test } from 'bun:test'
import { testApp } from './helpers'

interface Item { changeId: string; kind: string; sentence: string; actorName: string; effectCount: number; causedBy: string | null; objectType: string }
interface Feed { entries: Item[]; nextCursor: string | null }
interface Detail {
  entry: Item & { fields: { label: string; before: string; after: string }[] }
  cause: Item | null
  effects: { people: { employeeId: string; summary: string }[]; other: Item[]; entries: { changeId: string; sentence: string }[] }
}
interface Write { change: { changeId: string } }

const relocate = { changes: { workCountry: 'US', workState: 'CA', workCity: 'San Francisco', changeNote: 'Relocated' }, effectiveFrom: '2026-12-01' }

describe('activity log', () => {
  test('feed: newest first, top-level only, readable sentences', async () => {
    const { call } = await testApp()
    const saved = await call<Write>('PATCH', '/employees/emp_sofia', relocate)
    const feed = await call<Feed>('GET', '/changes')
    expect(feed.status).toBe(200)
    expect(feed.body.entries.every((e) => e.causedBy === null)).toBe(true)
    const [first, second] = feed.body.entries
    expect(first?.changeId).toBe(saved.body.change.changeId)
    expect(first?.sentence).toBe('Hannah Lee (HR) moved Sofia Alvarez to San Francisco, CA, from 1 Dec 2026')
    expect(first?.effectCount).toBe(3)
    expect(second?.kind).toBe('import')
    expect(second?.sentence).toBe('System imported the initial company data')
  })

  test('pagination with a cursor, and filters by actor, person, type and dates', async () => {
    const { call } = await testApp()
    await call('PATCH', '/employees/emp_sofia', relocate)
    await call('PATCH', '/employees/emp_tom', { changes: { department: 'Sales' }, effectiveFrom: '2026-12-01', actorId: 'usr_admin' })
    await call('POST', '/groups/pilot-program/picks', { include: ['emp_tom'], exclude: [], remove: [], effectiveFrom: '2026-12-10' })

    const page1 = await call<Feed>('GET', '/changes?limit=2')
    expect(page1.body.entries).toHaveLength(2)
    expect(page1.body.nextCursor).not.toBeNull()
    const page2 = await call<Feed>(`GET`, `/changes?limit=2&cursor=${page1.body.nextCursor}`)
    expect(page2.body.entries.map((e) => e.kind)).toEqual(['employee', 'import'])
    expect(page2.body.nextCursor).toBeNull()
    const ids = [...page1.body.entries, ...page2.body.entries].map((e) => e.changeId)
    expect(new Set(ids).size).toBe(4)

    expect((await call<Feed>('GET', '/changes?actorId=usr_admin')).body.entries.map((e) => e.sentence))
      .toEqual(['Maya Chen (Admin) changed Tom Becker: department Finance → Sales, from 1 Dec 2026'])
    const tom = (await call<Feed>('GET', '/changes?employeeId=emp_tom')).body.entries.map((e) => e.kind)
    expect(tom).toEqual(['picks', 'employee', 'import'])
    expect((await call<Feed>('GET', '/changes?objectType=group_pick')).body.entries[0]?.sentence)
      .toBe('Hannah Lee (HR) added Tom Becker to “Pilot program”, from 10 Dec 2026')
    expect((await call<Feed>('GET', '/changes?from=2027-01-01')).body.entries).toEqual([])
    expect((await call<Feed>('GET', '/changes?to=2026-12-09')).body.entries).toEqual([])
  })

  test('GET /changes/:id returns the fields, the cause and the effects per person', async () => {
    const { call } = await testApp()
    const saved = await call<Write>('PATCH', '/employees/emp_sofia', relocate)
    const res = await call<Detail>('GET', `/changes/${saved.body.change.changeId}`)
    expect(res.status).toBe(200)
    expect(res.body.entry.fields).toContainEqual({ label: 'Work state', before: 'TX', after: 'CA' })
    expect(res.body.cause).toBeNull()
    expect(res.body.effects.people).toHaveLength(1)
    expect(res.body.effects.people[0]?.summary).toContain('Sofia Alvarez: switched Sick leave from Standard Sick Leave to CA Sick Leave')
    const effect = res.body.effects.entries[0]
    const child = await call<Detail>('GET', `/changes/${effect?.changeId}`)
    expect(child.body.cause?.changeId).toBe(saved.body.change.changeId)
    expect((await call('GET', '/changes/chg_nope')).status).toBe(404)
  })
})

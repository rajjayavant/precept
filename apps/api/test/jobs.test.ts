import { describe, expect, test } from 'bun:test'
import type { Assignment } from '@hr/core'
import { testApp } from './helpers'

interface JobRun { fromDate: string; toDate: string; status: string; employeesSynced: number; triggersFound: number }
interface DailyResult { run: JobRun | null; skipped: boolean; changeId: string | null }

describe('daily job', () => {
  test('first run on the import day is recorded with nothing to do; a second run is skipped', async () => {
    const { call, repo } = await testApp('2026-12-10')
    const counts = await repo.tableCounts()
    const res = await call<DailyResult>('POST', '/jobs/daily/run')
    expect(res.body.skipped).toBe(false)
    expect(res.body.changeId).toBeNull()
    expect(res.body.run).toMatchObject({ fromDate: '2026-12-10', toDate: '2026-12-10', status: 'succeeded', employeesSynced: 0 })
    expect(await repo.tableCounts()).toEqual(counts)
    expect((await call<DailyResult>('POST', '/jobs/daily/run')).body.skipped).toBe(true)
    expect((await call<JobRun[]>('GET', '/jobs/daily')).body).toHaveLength(1)
  })

  test('catches up across the tenure crossings, once, and is idempotent', async () => {
    const { call, repo } = await testApp('2026-12-20')
    const first = await call<DailyResult>('POST', '/jobs/daily/run')
    expect(first.body.skipped).toBe(false)
    expect(first.body.run).toMatchObject({ fromDate: '2026-12-10', toDate: '2026-12-20', status: 'succeeded', employeesSynced: 2 })
    expect(first.body.changeId).not.toBeNull()

    const sofia = (await repo.assignmentsFor(['emp_sofia'])).filter((a: Assignment) => a.policyId === 'pol_vacation_senior')
    expect(sofia.map((a) => a.validFrom)).toEqual(['2026-12-20'])
    const counts = await repo.tableCounts()

    const second = await call<DailyResult>('POST', '/jobs/daily/run')
    expect(second.body.skipped).toBe(true)
    expect(second.body.run?.toDate).toBe('2026-12-20')
    expect(await repo.tableCounts()).toEqual(counts)
    expect((await call<JobRun[]>('GET', '/jobs/daily')).body).toHaveLength(1)
  })

  test('runs again when the date moves on, from where it stopped', async () => {
    let today = '2026-12-16'
    const { call, repo } = await testApp(() => today)
    const a = await call<DailyResult>('POST', '/jobs/daily/run')
    expect(a.body.run).toMatchObject({ fromDate: '2026-12-10', toDate: '2026-12-16', employeesSynced: 1 })
    today = '2026-12-21'
    const b = await call<DailyResult>('POST', '/jobs/daily/run')
    expect(b.body.run).toMatchObject({ fromDate: '2026-12-16', toDate: '2026-12-21', employeesSynced: 1 })
    const tom = (await repo.assignmentsFor(['emp_tom'])).filter((x) => x.policyId === 'pol_401k_enhanced')
    expect(tom).toHaveLength(1)
  })
})

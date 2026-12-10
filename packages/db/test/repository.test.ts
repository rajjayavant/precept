import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolveAll } from '@hr/core'
import { SAMPLE_TODAY, sampleData, sampleUsers } from '@hr/core/fixtures'
import { bootstrapDatabase, bunClient, MIGRATIONS_DIR, openDatabase, readMigrations, SEED_FILE } from '../src/bun-client'
import { SEED_ROOT_CHANGE_ID, buildSeedStatements, createRepository, migrate, statements, toSqlScript } from '../src/index'

const seeded = async () => {
  const { client } = await bootstrapDatabase(':memory:')
  return { client, repo: createRepository(client) }
}

describe('migrate', () => {
  test('applies once, tracked in _migrations', async () => {
    const client = bunClient(openDatabase(':memory:'))
    const all = ['0001_init.sql', '0002_job_runs.sql']
    expect(await migrate(client, readMigrations(MIGRATIONS_DIR))).toEqual(all)
    expect(await migrate(client, readMigrations(MIGRATIONS_DIR))).toEqual([])
    expect((await client.all<{ name: string }>('SELECT name FROM _migrations ORDER BY name')).map((r) => r.name)).toEqual(all)
  })
})

describe('batch', () => {
  test('is atomic: a failing statement rolls everything back', async () => {
    const { client, repo } = await seeded()
    const before = await repo.tableCounts()
    const ok = statements.insertUser({ userId: 'usr_new', name: 'New', role: 'hr', employeeId: null })
    const bad = statements.insertUser({ userId: 'usr_hr', name: 'Duplicate', role: 'hr', employeeId: null })
    await expect(client.batch([ok, bad])).rejects.toThrow()
    expect(await repo.tableCounts()).toEqual(before)
  })

  test('schema constraints hold: one open record per employee', async () => {
    const { client } = await seeded()
    const maya = sampleData.employees[0]!
    await expect(client.batch([statements.insertEmployee({ ...maya, validFrom: '2026-12-01' })])).rejects.toThrow()
  })
})

describe('seed', () => {
  test('the committed seed.sql is up to date', () => {
    const generated = toSqlScript(buildSeedStatements(sampleData, sampleUsers, SAMPLE_TODAY))
    expect(readFileSync(SEED_FILE, 'utf8').endsWith(generated)).toBe(true)
  })

  test('every seeded row has a change_log entry caused by the root', async () => {
    const { repo } = await seeded()
    const counts = await repo.tableCounts()
    expect(counts).toMatchObject({ employees: 17, groups: 3, group_picks: 3, policy_categories: 15, policies: 34, rules: 30, users: 3 })
    const effects = await repo.changeEffects(SEED_ROOT_CHANGE_ID)
    expect(effects.length).toBe(counts.change_log - 1)
    expect(effects.filter((e) => e.action === 'assigned')).toHaveLength(counts.assignments)
    const priya = await repo.assignmentsFor(['emp_priya'])
    for (const a of priya) expect((await repo.changeById(a.changeId))?.causedBy).toBe(SEED_ROOT_CHANGE_ID)
  })
})

describe('repository', () => {
  test('loadDataset returns the fixtures: resolve gives identical results', async () => {
    const { repo } = await seeded()
    const data = await repo.loadDataset()
    expect(data.employees).toHaveLength(sampleData.employees.length)
    expect(JSON.stringify(resolveAll(data, SAMPLE_TODAY))).toBe(JSON.stringify(resolveAll(sampleData, SAMPLE_TODAY)))
  })

  test('employee reads', async () => {
    const { repo } = await seeded()
    expect((await repo.employeeHistory('emp_priya')).map((e) => e.workCity)).toEqual(['Mumbai', 'San Francisco'])
    expect((await repo.employeesOn('2026-02-01')).find((e) => e.employeeId === 'emp_priya')?.workCity).toBe('Mumbai')
    expect((await repo.employeesOn('2026-02-01')).some((e) => e.employeeId === 'emp_zoe')).toBe(false)
    expect(await repo.listCurrentEmployees()).toHaveLength(13)
  })

  test('assignment reads', async () => {
    const { repo } = await seeded()
    const history = await repo.assignmentHistory('emp_priya')
    expect(history.find((a) => a.policyId === 'pol_pay_monthly')).toMatchObject({ policyName: 'Monthly', validTo: '2026-06-01' })
    const counts = await repo.assignmentCountsByPolicy(SAMPLE_TODAY)
    expect(counts.pol_app_slack).toBe(11) // 13 people minus Ben (left) and Zoe (not started)
    expect(counts.pol_pay_monthly).toBe(1) // Arjun
    expect((await repo.ruleVersions('senior_vacation')).map((r) => r.version)).toEqual([2, 1])
  })

  test('change log reads', async () => {
    const { repo } = await seeded()
    const priya = await repo.changesFor('employee', 'emp_priya')
    expect(priya).toHaveLength(2)
    expect(priya.every((c) => c.causedBy === SEED_ROOT_CHANGE_ID)).toBe(true)
  })
})

import { describe, expect, test } from 'bun:test'
import type { Dataset } from '../src/index'
import { buildFacts } from '../src/engine/facts'
import { sampleData } from '../src/fixtures/sample'
import { makeEmployee } from './helpers'

const empty: Omit<Dataset, 'employees'> = { groups: [], groupPicks: [], categories: [], policies: [], rules: [] }

describe('buildFacts', () => {
  test('includes record fields and computed tenure', () => {
    const f = buildFacts(sampleData, 'emp_sofia', '2026-12-20')
    expect(f?.values.department).toBe('Marketing')
    expect(f?.values.tenureYears).toBe(2)
    expect(f?.values.tenureDays).toBe(730)
    expect(buildFacts(sampleData, 'emp_sofia', '2026-12-19')?.values.tenureYears).toBe(1)
  })

  test('a Feb 29 join date has its anniversary on Feb 28 in non-leap years', () => {
    const data = { ...empty, employees: [makeEmployee({ employeeId: 'e1', joinDate: '2024-02-29', validFrom: '2024-02-29' })] }
    expect(buildFacts(data, 'e1', '2025-02-27')?.values.tenureYears).toBe(0)
    expect(buildFacts(data, 'e1', '2025-02-28')?.values.tenureYears).toBe(1)
  })

  test('isManager and directReportCount count employed reports on the date', () => {
    expect(buildFacts(sampleData, 'emp_daniel', '2026-09-30')?.values.directReportCount).toBe(4) // Priya, Arjun, Wei, Lena
    expect(buildFacts(sampleData, 'emp_daniel', '2026-10-01')?.values.directReportCount).toBe(3) // Lena moved to James
    // Wei's only report (Ben) leaves on 2026-08-31; Zoe (pre-hire) does not count until she joins.
    expect(buildFacts(sampleData, 'emp_wei', '2026-08-30')?.values.isManager).toBe(true)
    expect(buildFacts(sampleData, 'emp_wei', '2026-08-31')?.values.isManager).toBe(false)
    expect(buildFacts(sampleData, 'emp_wei', '2027-01-04')?.values.isManager).toBe(true)
  })

  test('custom attributes are exposed as text under custom.<key>', () => {
    const data = { ...empty, employees: [makeEmployee({ employeeId: 'e1', custom: { badge: 42, union: true } })] }
    const f = buildFacts(data, 'e1', '2026-01-01')
    expect(f?.values['custom.badge']).toBe('42')
    expect(f?.values['custom.union']).toBe('true')
    expect(buildFacts(sampleData, 'emp_maya', '2026-01-01')?.values['custom.costCenter']).toBe('CC-100')
  })

  test('no record on the date gives null', () => {
    expect(buildFacts(sampleData, 'emp_zoe', '2026-11-19')).toBeNull()
    expect(buildFacts(sampleData, 'nobody', '2026-11-19')).toBeNull()
  })
})

import { describe, expect, test } from 'bun:test'
import type { Assignment, ChangeLogEntry } from '@hr/core'
import { sampleData, sampleUsers } from '@hr/core/fixtures'
import {
  assignmentFromRow, assignmentToRow, categoryFromRow, categoryToRow, changeFromRow, changeToRow, employeeFromRow,
  employeeToRow, groupFromRow, groupToRow, pickFromRow, pickToRow, policyFromRow, policyToRow, ruleFromRow, ruleToRow,
  userFromRow, userToRow,
} from '../src/index'

describe('mappers round-trip every table', () => {
  test('source tables', () => {
    for (const e of sampleData.employees) expect(employeeFromRow(employeeToRow(e))).toEqual(e)
    for (const g of sampleData.groups) expect(groupFromRow(groupToRow(g))).toEqual(g)
    for (const p of sampleData.groupPicks) expect(pickFromRow(pickToRow(p))).toEqual(p)
    for (const c of sampleData.categories) expect(categoryFromRow(categoryToRow(c))).toEqual(c)
    for (const p of sampleData.policies) expect(policyFromRow(policyToRow(p))).toEqual(p)
    for (const r of sampleData.rules) expect(ruleFromRow(ruleToRow(r, 'x'))).toEqual(r)
    for (const u of sampleUsers) expect(userFromRow(userToRow(u))).toEqual(u)
  })

  test('snake_case columns, 0/1 booleans and JSON text', () => {
    const row = employeeToRow(sampleData.employees[0]!)
    expect(row).toMatchObject({ employee_id: 'emp_maya', work_state: 'CA', custom_json: '{"costCenter":"CC-100"}' })
    expect(categoryToRow(sampleData.categories[0]!).required).toBe(1)
    expect(ruleToRow({ ...sampleData.rules[0]!, isOverride: true }, 'time_off.vacation')).toMatchObject({ is_override: 1, category_key: 'time_off.vacation' })
    expect(groupToRow({ ...sampleData.groups[0]!, condition: null }).condition_json).toBeNull()
  })

  test('assignments and change log', () => {
    const a: Assignment = { assignmentId: 'asg_1', employeeId: 'e', policyId: 'p', categoryKey: 'c', validFrom: '2026-01-01', validTo: null, via: 'default', ruleId: null, reason: 'r', changeId: 'chg_1' }
    expect(assignmentFromRow(assignmentToRow(a))).toEqual(a)
    const c: ChangeLogEntry = { changeId: 'chg_1', at: '2026-01-01T00:00:00Z', actorId: 'usr_hr', objectType: 'rule', objectId: 'k', action: 'updated', before: { a: 1 }, after: [1, 'two'], causedBy: null, note: null }
    expect(changeFromRow(changeToRow(c))).toEqual(c)
    expect(changeToRow({ ...c, before: null }).before_json).toBeNull()
  })

  test('custom fields keep only scalar values', () => {
    const row = { ...employeeToRow(sampleData.employees[0]!), custom_json: '{"a":1,"b":{"nested":true},"c":null}' }
    expect(employeeFromRow(row).custom).toEqual({ a: 1, c: null })
  })
})

import { describe, expect, test } from 'bun:test'
import type { Dataset, Group } from '../src/index'
import { applyChange, groupMembersOn, impactedEmployees, validateGroup } from '../src/index'
import { sampleData } from '../src/fixtures/sample'
import { resolveOne } from './helpers'

const withGroups = (...groups: Group[]): Dataset => ({ ...sampleData, groups: [...sampleData.groups, ...groups] })
const group = (groupId: string, condition: Group['condition']): Group =>
  ({ groupId, validFrom: '2025-01-01', validTo: null, name: groupId, description: null, condition })

describe('groups', () => {
  test('condition membership', () => {
    expect(groupMembersOn(sampleData, 'california-hourly', '2026-12-10')).toEqual(['emp_carlos'])
  })

  test('a dated include pick applies from its start date', () => {
    expect(groupMembersOn(sampleData, 'pilot-program', '2026-10-31')).toEqual(['emp_daniel'])
    expect(groupMembersOn(sampleData, 'pilot-program', '2026-11-01')).toEqual(['emp_daniel', 'emp_priya'])
    expect(groupMembersOn(sampleData, 'pilot-program', '2026-02-28')).toEqual([])
  })

  test('an exclude pick beats a condition match', () => {
    // Wei manages Ben until 2026-08-31, so matches department + isManager, but is excluded.
    expect(groupMembersOn(sampleData, 'engineering-leads', '2026-08-01')).toEqual(['emp_daniel'])
    const withoutPick = { ...sampleData, groupPicks: sampleData.groupPicks.filter((p) => p.mode !== 'exclude') }
    expect(groupMembersOn(withoutPick, 'engineering-leads', '2026-08-01')).toEqual(['emp_daniel', 'emp_wei'])
  })

  test('nested inGroup', () => {
    const data = withGroups(group('leads-club', { inGroup: 'engineering-leads' }))
    expect(groupMembersOn(data, 'leads-club', '2026-12-10')).toEqual(['emp_daniel'])
    // Sorted by name, byte order: "Engineering leads", "Pilot program", "leads-club".
    expect(resolveOne(data, 'emp_daniel', '2026-12-10').groups.map((g) => g.groupId)).toEqual(['engineering-leads', 'pilot-program', 'leads-club'])
  })

  test('a cycle is rejected by validation and never matches in the evaluator', () => {
    const a = group('loop-a', { any: [{ inGroup: 'loop-b' }, { attribute: 'department', operator: 'eq', value: 'Engineering' }] })
    const b = group('loop-b', { inGroup: 'loop-a' })
    const data = withGroups(a, b)
    expect(validateGroup(withGroups(a), b).map((e) => e.message).join()).toContain(`This group can't include "loop-a", because that group already includes this one`)
    expect(groupMembersOn(data, 'loop-a', '2026-12-10')).toEqual([])
    expect(groupMembersOn(data, 'loop-b', '2026-12-10')).toEqual([])
    // A group that merely depends on a cyclic group still evaluates (to no members).
    expect(groupMembersOn(withGroups(a, b, group('outer', { inGroup: 'loop-a' })), 'outer', '2026-12-10')).toEqual([])
    // Hand-picks still work for a cyclic group.
    const picked = { ...data, groupPicks: [...data.groupPicks, { groupId: 'loop-a', employeeId: 'emp_tom', mode: 'include' as const, validFrom: '2025-01-01', validTo: null, addedBy: 'x' }] }
    expect(groupMembersOn(picked, 'loop-a', '2026-12-10')).toEqual(['emp_tom'])
  })

  test('a group with no record on the date has no members', () => {
    const ended = { ...sampleData, groups: sampleData.groups.map((g) => (g.groupId === 'pilot-program' ? { ...g, validTo: '2026-12-01' } : g)) }
    expect(groupMembersOn(ended, 'pilot-program', '2026-12-10')).toEqual([])
  })

  test('people who are not employed are in no group', () => {
    expect(groupMembersOn(sampleData, 'engineering-leads', '2026-08-31')).toEqual(['emp_daniel'])
    const benPicked = { ...sampleData, groupPicks: [...sampleData.groupPicks, { groupId: 'pilot-program', employeeId: 'emp_ben', mode: 'include' as const, validFrom: '2025-01-01', validTo: null, addedBy: 'x' }] }
    expect(groupMembersOn(benPicked, 'pilot-program', '2026-08-30')).toContain('emp_ben')
    expect(groupMembersOn(benPicked, 'pilot-program', '2026-08-31')).not.toContain('emp_ben')
  })

  test('a new group can be created with picks in the same change', () => {
    const g: Group = { groupId: 'onboarding-buddies', validFrom: '2026-12-01', validTo: null, name: 'Onboarding buddies', description: null, condition: null }
    expect(validateGroup(sampleData, g).map((e) => e.message)).toEqual(['Add a condition or pick at least one person'])
    expect(validateGroup(sampleData, g, ['emp_tom'])).toEqual([])
    const change = { type: 'group_saved' as const, group: g, include: ['emp_tom'], exclude: [], actorId: 'usr_hr' }
    const after = applyChange(sampleData, change)
    expect(groupMembersOn(after, 'onboarding-buddies', '2026-12-10')).toEqual(['emp_tom'])
    expect(after.groupPicks.at(-1)).toEqual({ groupId: 'onboarding-buddies', employeeId: 'emp_tom', mode: 'include', validFrom: '2026-12-01', validTo: null, addedBy: 'usr_hr' })
    expect(impactedEmployees(sampleData, after, change)).toEqual(['emp_tom'])
  })
})

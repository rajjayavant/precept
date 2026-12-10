// Shared test helpers (not a test file itself).
import type { Assignment, Dataset, Employee, Rule } from '../src/index'
import type { ResolveResult, WritePlan } from '../src/index'
import { resolve } from '../src/index'

export function resolveOne(data: Dataset, employeeId: string, date: string): ResolveResult {
  const [result] = resolve(data, [employeeId], date)
  if (!result) throw new Error(`no result for ${employeeId}`)
  return result
}

/** Policy ids an employee has, in output order. */
export const policyIds = (r: ResolveResult): string[] => r.policies.map((p) => p.policyId)

/** The policy in a category (first one for 'many' categories). */
export const inCategory = (r: ResolveResult, categoryKey: string) => r.policies.find((p) => p.categoryKey === categoryKey)

export const hasPolicy = (r: ResolveResult, policyId: string) => r.policies.some((p) => p.policyId === policyId)

export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const v of Object.values(value)) deepFreeze(v)
  }
  return value
}

/** Deterministic pseudo-random shuffle (mulberry32). */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  let s = seed >>> 0
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const a = out[i] as T
    out[i] = out[j] as T
    out[j] = a
  }
  return out
}

export function shuffleDataset(data: Dataset, seed: number): Dataset {
  return {
    employees: shuffle(data.employees, seed),
    groups: shuffle(data.groups, seed + 1),
    groupPicks: shuffle(data.groupPicks, seed + 2),
    categories: shuffle(data.categories, seed + 3),
    policies: shuffle(data.policies, seed + 4),
    rules: shuffle(data.rules, seed + 5),
  }
}

export function makeRule(fields: Partial<Rule> & Pick<Rule, 'ruleKey' | 'policyId' | 'condition'>): Rule {
  return {
    ruleId: `${fields.ruleKey}_v${fields.version ?? 1}`, version: 1, name: fields.ruleKey, effect: 'include',
    priority: 500, isOverride: false, validFrom: '2025-01-01', validTo: null, status: 'active',
    createdBy: 'usr_test', createdAt: '2025-01-01T00:00:00.000Z',
    ...fields,
  }
}

export function makeEmployee(fields: Partial<Employee> & Pick<Employee, 'employeeId'>): Employee {
  return {
    validFrom: '2020-01-01', validTo: null, name: fields.employeeId, email: `${fields.employeeId}@test.example`,
    joinDate: '2020-01-01', exitDate: null, status: 'active', title: 'Tester', level: 'IC2', department: 'QA',
    employmentType: 'full_time', payType: 'salaried', legalEntity: 'Test Inc.', managerId: null,
    workCountry: 'US', workState: null, workCity: null, workArrangement: 'remote', homeCountry: 'US', homeState: null,
    custom: {}, changeNote: null,
    ...fields,
  }
}

/** Apply a write plan the way the reconcile job will: close, then insert with new ids. */
export function applyPlan(existing: readonly Assignment[], plan: WritePlan, changeId: string): Assignment[] {
  const closes = new Map(plan.close.map((c) => [c.assignmentId, c.validTo]))
  const updated = existing.map((a) => (closes.has(a.assignmentId) ? { ...a, validTo: closes.get(a.assignmentId) ?? null } : a))
  const opened = plan.open.map((o, i) => ({ ...o, assignmentId: `${changeId}_${i}`, changeId }))
  return [...updated, ...opened]
}

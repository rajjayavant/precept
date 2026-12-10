// Readable names and values for activity text: people, policies, rules, groups, users and dates.
import { describeCondition, type Condition, type Dataset, type Id, type User } from '@hr/core'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** '2026-06-01' (or a timestamp) → '1 Jun 2026'. */
export function day(iso: string | null | undefined): string {
  if (!iso) return 'no end'
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? m} ${y}`
}

/** 'full_time' → 'Full time'. */
export const humanize = (v: string) => { const s = v.replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1) }

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const str = (v: unknown): string | null => (typeof v === 'string' ? v : null)

export interface Names {
  data: Dataset
  actor(id: Id): string
  employee(id: Id): string
  policy(id: Id): string
  category(key: string): string
  categoryOfPolicy(policyId: Id): string | null
  group(id: Id): string
  rule(key: Id): string
  condition(c: unknown): string
}

export function names(data: Dataset, users: User[]): Names {
  const latest = <T extends { validFrom: string }>(rows: T[]) => [...rows].sort((a, b) => (a.validFrom < b.validFrom ? 1 : -1))[0]
  const roles: Record<string, string> = { admin: 'Admin', hr: 'HR', manager: 'Manager', employee: 'Employee' }
  return {
    data,
    actor: (id) => {
      const u = users.find((x) => x.userId === id)
      if (!u) return id
      return u.role === 'system' ? 'System' : `${u.name} (${roles[u.role] ?? u.role})`
    },
    employee: (id) => latest(data.employees.filter((e) => e.employeeId === id))?.name ?? id,
    policy: (id) => data.policies.find((p) => p.policyId === id)?.name ?? id,
    category: (key) => data.categories.find((c) => c.categoryKey === key)?.label ?? key,
    categoryOfPolicy: (id) => data.policies.find((p) => p.policyId === id)?.categoryKey ?? null,
    group: (id) => latest(data.groups.filter((g) => g.groupId === id))?.name ?? id,
    rule: (key) => [...data.rules].filter((r) => r.ruleKey === key).sort((a, b) => b.version - a.version)[0]?.name ?? key,
    condition: (c) => (c === null || c === undefined ? 'Hand-picked only' : describeCondition(c as Condition, data)),
  }
}

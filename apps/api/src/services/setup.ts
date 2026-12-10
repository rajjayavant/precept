// The setup checklist for a company admin, computed with the engine.
import { resolveAll, type ISODate } from '@hr/core'
import type { Repository } from '@hr/db'
import type { DatasetService } from './dataset'
import { DAILY_JOB } from './daily-job'

export interface SetupCheck { key: 'defaults' | 'coverage' | 'policies_used' | 'daily_update'; ok: boolean; title: string; detail: string }

export function setupService({ repo, dataset, today }: { repo: Repository; dataset: DatasetService; today: () => ISODate }) {
  return {
    async status() {
      const date = today()
      const [data, lastRun] = await Promise.all([dataset.load(), repo.lastSucceededRun(DAILY_JOB)])
      const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

      const noDefault = data.categories.filter((c) => c.limit === 'one' && c.required && !c.defaultPolicyId)
        .sort((a, b) => a.sortOrder - b.sortOrder).map((c) => ({ categoryKey: c.categoryKey, label: c.label }))

      const missing = resolveAll(data, date).filter((r) => r.employed && r.emptyCategories.length > 0)
        .map((r) => ({ employeeId: r.employeeId, name: r.name, categories: r.emptyCategories.map((k) => data.categories.find((c) => c.categoryKey === k)?.label ?? k) }))

      const used = new Set([
        ...data.rules.filter((r) => r.status === 'active' && (r.validTo === null || r.validTo > date)).map((r) => r.policyId),
        ...data.categories.map((c) => c.defaultPolicyId).filter((id): id is string => !!id),
      ])
      const unused = data.policies.filter((p) => p.active && !used.has(p.policyId)).sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => ({ policyId: p.policyId, name: p.name, categoryKey: p.categoryKey }))

      const ranToday = !!lastRun && lastRun.toDate >= date
      const checks: SetupCheck[] = [
        { key: 'defaults', ok: noDefault.length === 0, title: 'Every required category has a default policy',
          detail: noDefault.length ? `Missing a default: ${noDefault.map((c) => c.label).join(', ')}` : 'People always get something in required categories.' },
        { key: 'coverage', ok: missing.length === 0, title: 'No active employee is missing a required policy',
          detail: missing.length ? `${plural(missing.length, 'person is', 'people are')} missing a required policy` : 'Everyone employed today has every required policy.' },
        { key: 'policies_used', ok: unused.length === 0, title: 'Every policy is used by at least one rule or is a default',
          detail: unused.length ? `${plural(unused.length, 'policy is', 'policies are')} not given to anyone: ${unused.map((p) => p.name).join(', ')}` : 'No unused policies.' },
        { key: 'daily_update', ok: ranToday, title: 'The daily update ran today',
          detail: lastRun ? `Last ran up to ${lastRun.toDate}` : 'It has not run yet.' },
      ]
      return { date, ok: checks.every((c) => c.ok), checks, categoriesWithoutDefault: noDefault, peopleMissingPolicies: missing, unusedPolicies: unused, lastRun }
    },
  }
}

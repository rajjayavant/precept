// Read-side composition for configuration: attribute/operator metadata, categories,
// rules with readable conditions and match counts, groups with members.
import {
  ATTRIBUTES, OPERATORS, describeCondition, groupMembersOn, isEmployedOn, employeeRecordOn, matchingEmployees, resolve,
  type Dataset, type ISODate, type Id, type Rule,
} from '@hr/core'
import type { Repository } from '@hr/db'
import { notFound } from '../lib/errors'
import type { DatasetService } from './dataset'

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const latest = <T extends { validFrom: string }>(items: T[]) => [...items].sort((a, b) => byText(a.validFrom, b.validFrom)).at(-1)

function ruleView(data: Dataset, rule: Rule, date: ISODate) {
  const live = rule.validFrom <= date && (rule.validTo === null || date < rule.validTo)
  return {
    ...rule,
    policyName: data.policies.find((p) => p.policyId === rule.policyId)?.name ?? rule.policyId,
    conditionText: describeCondition(rule.condition, data),
    inEffect: live && rule.status === 'active',
    /** People who match the condition today (for drafts: who would). */
    matchCount: live || rule.validFrom > date ? matchingEmployees(data, rule.condition, live ? date : rule.validFrom).length : 0,
  }
}

export function catalogService({ repo, dataset, today }: { repo: Repository; dataset: DatasetService; today: () => ISODate }) {
  return {
    attributes: () => ATTRIBUTES.map(({ key, label, type, options, ranked, source }) => ({ key, label, type, options: options ?? null, ranked: ranked ?? false, source })),
    operators: () => Object.values(OPERATORS).map(({ key, types, value, ordered }) => ({ key, types, value, ordered })),

    async categories() {
      const [data, counts] = await Promise.all([dataset.load(), repo.assignmentCountsByPolicy(today())])
      return [...data.categories].sort((a, b) => a.sortOrder - b.sortOrder).map((c) => ({
        ...c,
        policies: data.policies.filter((p) => p.categoryKey === c.categoryKey).sort((a, b) => byText(a.name, b.name))
          .map((p) => ({ ...p, assignees: counts[p.policyId] ?? 0 })),
      }))
    },

    /** Rules in effect today, upcoming ones, and open drafts, grouped by category. */
    async rules(category?: string) {
      const data = await dataset.load()
      const date = today()
      const visible = data.rules.filter((r) => r.validTo === null || r.validTo > date)
      return [...data.categories].sort((a, b) => a.sortOrder - b.sortOrder)
        .filter((c) => !category || c.categoryKey === category)
        .map((c) => ({
          categoryKey: c.categoryKey, label: c.label, limit: c.limit, required: c.required,
          defaultPolicy: data.policies.find((p) => p.policyId === c.defaultPolicyId) ?? null,
          rules: visible.filter((r) => data.policies.find((p) => p.policyId === r.policyId)?.categoryKey === c.categoryKey)
            .sort((a, b) => Number(b.isOverride) - Number(a.isOverride) || a.priority - b.priority || byText(a.ruleId, b.ruleId))
            .map((r) => ruleView(data, r, date)),
        }))
    },

    async ruleVersions(ruleKey: Id) {
      const [data, versions] = await Promise.all([dataset.load(), repo.ruleVersions(ruleKey)])
      if (versions.length === 0) throw notFound(`Rule "${ruleKey}" not found`)
      return versions.map((r) => ruleView(data, r, today()))
    },

    async groups(date: ISODate) {
      const data = await dataset.load()
      return [...new Set(data.groups.map((g) => g.groupId))].sort().map((groupId) => {
        const g = latest(data.groups.filter((x) => x.groupId === groupId))
        return {
          groupId, name: g?.name ?? groupId, description: g?.description ?? null,
          conditionText: g?.condition ? describeCondition(g.condition, data) : 'Hand-picked only',
          memberCount: groupMembersOn(data, groupId, date).length,
        }
      })
    },

    async groupMembers(groupId: Id, date: ISODate) {
      const data = await dataset.load()
      if (!data.groups.some((g) => g.groupId === groupId)) throw notFound(`Group "${groupId}" not found`)
      return resolve(data, groupMembersOn(data, groupId, date), date).map((r) => ({
        employeeId: r.employeeId, name: r.name, via: r.groups.find((g) => g.groupId === groupId)?.via ?? 'condition',
      }))
    },

    /** Current people for pickers (manager, employeeIn). */
    async people() {
      const data = await dataset.load()
      const date = today()
      return [...new Set(data.employees.map((e) => e.employeeId))]
        .map((id) => employeeRecordOn(data, id, date) ?? latest(data.employees.filter((e) => e.employeeId === id)))
        .filter((r) => r !== undefined)
        .map((r) => ({ employeeId: r.employeeId, name: r.name, employed: isEmployedOn(r, date) }))
        .sort((a, b) => byText(a.name, b.name))
    },
  }
}
export type CatalogService = ReturnType<typeof catalogService>

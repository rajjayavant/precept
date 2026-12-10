// Read-side composition for groups: the list, one group's records/picks/usage, and members.
import {
  conditionGroupRefs, describeCondition, groupMembersOn, resolve,
  type Dataset, type Group, type ISODate, type Id,
} from '@hr/core'
import { notFound } from '../lib/errors'
import type { DatasetService } from './dataset'

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const onDate = (r: { validFrom: string; validTo: string | null }, d: ISODate) => r.validFrom <= d && (r.validTo === null || d < r.validTo)

/** The record in effect on `date`, else the latest one. */
function recordFor(data: Dataset, groupId: Id, date: ISODate): Group | undefined {
  const records = data.groups.filter((g) => g.groupId === groupId).sort((a, b) => byText(a.validFrom, b.validFrom))
  return records.find((g) => onDate(g, date)) ?? records.at(-1)
}

/** How members are decided on `date`: by condition, by hand, or both. */
function modeOf(data: Dataset, record: Group, date: ISODate): 'condition' | 'picked' | 'both' {
  if (record.condition === null) return 'picked'
  return data.groupPicks.some((p) => p.groupId === record.groupId && onDate(p, date)) ? 'both' : 'condition'
}

/** Latest version of each rule (not yet ended) whose condition names the group. */
function rulesUsing(data: Dataset, groupId: Id, today: ISODate) {
  const latest = new Map<Id, Dataset['rules'][number]>()
  for (const r of data.rules) {
    if (r.validTo !== null && r.validTo <= today) continue
    const prev = latest.get(r.ruleKey)
    if (!prev || r.version > prev.version) latest.set(r.ruleKey, r)
  }
  return [...latest.values()]
    .filter((r) => conditionGroupRefs(r.condition).includes(groupId))
    .map((r) => ({ ruleKey: r.ruleKey, name: r.name, status: r.status, policyName: data.policies.find((p) => p.policyId === r.policyId)?.name ?? r.policyId }))
    .sort((a, b) => byText(a.name, b.name))
}

const personName = (data: Dataset, id: Id) =>
  data.employees.filter((e) => e.employeeId === id).sort((a, b) => byText(a.validFrom, b.validFrom)).at(-1)?.name ?? id

export function groupService({ dataset, today }: { dataset: DatasetService; today: () => ISODate }) {
  return {
    async list(date: ISODate) {
      const data = await dataset.load()
      return [...new Set(data.groups.map((g) => g.groupId))].map((groupId) => {
        const g = recordFor(data, groupId, date)
        return {
          groupId, name: g?.name ?? groupId, description: g?.description ?? null,
          conditionText: g?.condition ? describeCondition(g.condition, data) : 'Hand-picked only',
          mode: g ? modeOf(data, g, date) : 'picked',
          memberCount: groupMembersOn(data, groupId, date).length,
          usedBy: rulesUsing(data, groupId, today()).length,
        }
      }).sort((a, b) => byText(a.name, b.name))
    },

    async detail(groupId: Id, date: ISODate) {
      const data = await dataset.load()
      const record = recordFor(data, groupId, date)
      if (!record) throw notFound(`Group "${groupId}" not found`)
      const describe = (g: Group) => ({ ...g, conditionText: g.condition ? describeCondition(g.condition, data) : null })
      return {
        record: describe(record),
        mode: modeOf(data, record, date),
        history: data.groups.filter((g) => g.groupId === groupId).sort((a, b) => byText(b.validFrom, a.validFrom)).map(describe),
        picks: data.groupPicks.filter((p) => p.groupId === groupId)
          .map((p) => ({ employeeId: p.employeeId, name: personName(data, p.employeeId), mode: p.mode, validFrom: p.validFrom, validTo: p.validTo, addedBy: p.addedBy }))
          .sort((a, b) => byText(b.validFrom, a.validFrom) || byText(a.name, b.name)),
        memberCount: groupMembersOn(data, groupId, date).length,
        usedByRules: rulesUsing(data, groupId, today()),
      }
    },

    async members(groupId: Id, date: ISODate) {
      const data = await dataset.load()
      if (!data.groups.some((g) => g.groupId === groupId)) throw notFound(`Group "${groupId}" not found`)
      return resolve(data, groupMembersOn(data, groupId, date), date).map((r) => ({
        employeeId: r.employeeId, name: r.name, via: r.groups.find((g) => g.groupId === groupId)?.via ?? 'condition',
      }))
    },
  }
}
export type GroupService = ReturnType<typeof groupService>

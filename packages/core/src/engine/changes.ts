// applyChange: the dataset after a change. Pure: returns new arrays and objects, never mutates.
// It does not validate; call validateRule / validateGroup first.
import type { Dataset, Employee, GroupPick, ISODate, Id } from '../types/domain'
import type { Change } from '../types/engine'
import { isOnDate } from '../lib/dates'
import { applyCategoryUpdated, applyPolicySaved } from './policy-changes'
import { applyReorder } from './reorder'

interface Dated { validFrom: ISODate; validTo: ISODate | null }

/** Close every record matching `pick` that is in effect on `date` (validTo = date). */
function closeOn<T extends Dated>(records: readonly T[], pick: (r: T) => boolean, date: ISODate): T[] {
  return records.map((r) => (pick(r) && isOnDate(r.validFrom, r.validTo, date) ? { ...r, validTo: date } : r))
}

export function applyChange(data: Dataset, change: Change): Dataset {
  switch (change.type) {
    case 'employee_added':
      return { ...data, employees: [...data.employees, change.employee] }

    case 'employee_updated':
      return { ...data, employees: updateEmployee(data.employees, change) }

    case 'rule_saved': {
      const { rule } = change
      // A rule has at most one draft: saving a new version (draft or active) replaces it.
      const withoutDraft = data.rules.filter((r) => !(r.ruleKey === rule.ruleKey && r.status === 'draft'))
      // A draft is not in effect, so saving one leaves the active version alone.
      const rules = rule.status === 'active'
        ? closeOn(withoutDraft, (r) => r.ruleKey === rule.ruleKey && r.status === 'active', rule.validFrom)
        : withoutDraft
      return { ...data, rules: [...rules, rule] }
    }

    case 'rules_reordered':
      return applyReorder(data, change)

    case 'policy_saved':
      return applyPolicySaved(data, change)

    case 'category_updated':
      return applyCategoryUpdated(data, change)

    case 'rule_draft_discarded':
      return { ...data, rules: data.rules.filter((r) => !(r.ruleKey === change.ruleKey && r.status === 'draft')) }

    case 'rule_ended': {
      const inEffect = data.rules.some((r) => r.ruleKey === change.ruleKey && r.status === 'active' && isOnDate(r.validFrom, r.validTo, change.effectiveFrom))
      if (!inEffect) throw new Error(`Rule "${change.ruleKey}" has no active version in effect on ${change.effectiveFrom}`)
      return { ...data, rules: closeOn(data.rules, (r) => r.ruleKey === change.ruleKey && r.status === 'active', change.effectiveFrom) }
    }

    case 'group_saved': {
      const { group } = change
      const groups = [...closeOn(data.groups, (g) => g.groupId === group.groupId, group.validFrom), group]
      const picks = picksFrom(group.groupId, change.include ?? [], change.exclude ?? [], group.validFrom, change.actorId ?? 'system')
      if (picks.length === 0) return { ...data, groups }
      const touched = new Set(picks.map((p) => p.employeeId))
      const kept = closeOn(data.groupPicks, (p) => p.groupId === group.groupId && touched.has(p.employeeId), group.validFrom)
      return { ...data, groups, groupPicks: [...kept, ...picks] }
    }

    case 'group_picks_changed': {
      const { groupId, effectiveFrom, actorId } = change
      const touched = new Set([...change.include, ...change.exclude, ...change.remove])
      const kept = closeOn(data.groupPicks, (p) => p.groupId === groupId && touched.has(p.employeeId), effectiveFrom)
      return { ...data, groupPicks: [...kept, ...picksFrom(groupId, change.include, change.exclude, effectiveFrom, actorId)] }
    }
  }
}

function picksFrom(groupId: Id, include: readonly Id[], exclude: readonly Id[], validFrom: ISODate, addedBy: Id): GroupPick[] {
  return [
    ...include.map((employeeId) => ({ employeeId, mode: 'include' as const })),
    ...exclude.map((employeeId) => ({ employeeId, mode: 'exclude' as const })),
  ].map(({ employeeId, mode }) => ({ groupId, employeeId, mode, validFrom, validTo: null, addedBy }))
}

function updateEmployee(employees: readonly Employee[], change: Extract<Change, { type: 'employee_updated' }>): Employee[] {
  const { employeeId, effectiveFrom, changes } = change
  const mine = employees.filter((e) => e.employeeId === employeeId)
  const current = mine.find((e) => isOnDate(e.validFrom, e.validTo, effectiveFrom))
  if (!current) throw new Error(`Employee "${employeeId}" has no record on ${effectiveFrom}`)
  const later = mine.find((e) => e.validFrom > effectiveFrom)
  if (later) {
    throw new Error(`Employee "${employeeId}" already has a record starting ${later.validFrom}; changes effective before a future record are not supported`)
  }
  // Keys explicitly set to undefined in a Partial must not erase existing fields.
  const defined = Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined))
  const merged: Employee = { ...current, ...defined, employeeId, changeNote: changes.changeNote ?? null }
  if (current.validFrom === effectiveFrom) {
    return employees.map((e) => (e === current ? { ...merged, validFrom: current.validFrom, validTo: current.validTo } : e))
  }
  return [
    ...employees.map((e) => (e === current ? { ...e, validTo: effectiveFrom } : e)),
    { ...merged, validFrom: effectiveFrom, validTo: current.validTo },
  ]
}

// The change_log entry describing a change itself (before/after of the object it touches).
import { effectiveDateOf, employeeRecordOn, type Change, type ChangeLogEntry, type Dataset, type Id } from '@hr/core'
import { newId } from '@hr/db'

type Described = Pick<ChangeLogEntry, 'objectType' | 'objectId' | 'action' | 'before' | 'after' | 'note'>

function describe(before: Dataset, after: Dataset, change: Change): Described {
  const date = effectiveDateOf(change)
  const note = `Effective ${date}`
  switch (change.type) {
    case 'employee_added':
      return { objectType: 'employee', objectId: change.employee.employeeId, action: 'created', before: null, after: change.employee, note: `Onboarding, starts ${change.employee.joinDate}` }
    case 'employee_updated':
      return {
        objectType: 'employee', objectId: change.employeeId, action: 'updated',
        before: employeeRecordOn(before, change.employeeId, date) ?? null, after: employeeRecordOn(after, change.employeeId, date) ?? null,
        note: change.changes.changeNote ? `${change.changes.changeNote}. ${note}` : note,
      }
    case 'rule_saved': {
      const previous = before.rules.filter((r) => r.ruleKey === change.rule.ruleKey).sort((a, b) => b.version - a.version)[0] ?? null
      const draft = change.rule.status === 'draft' ? 'Draft saved. ' : ''
      return { objectType: 'rule', objectId: change.rule.ruleKey, action: previous ? 'updated' : 'created', before: previous, after: change.rule, note: `${draft}${note}` }
    }
    case 'rule_ended': {
      const find = (d: Dataset) => d.rules.filter((r) => r.ruleKey === change.ruleKey).sort((a, b) => b.version - a.version)[0] ?? null
      return { objectType: 'rule', objectId: change.ruleKey, action: 'ended', before: find(before), after: find(after), note }
    }
    case 'rules_reordered': {
      // before/after: the tier's rules with their priorities on the effective date.
      const tier = (d: Dataset) => d.rules
        .filter((r) => change.order.includes(r.ruleKey) && r.status === 'active' && r.validFrom <= date && (r.validTo === null || date < r.validTo))
        .sort((a, b) => a.priority - b.priority)
        .map((r) => ({ ruleKey: r.ruleKey, name: r.name, priority: r.priority, version: r.version }))
      const tierName = change.isOverride ? 'overrides' : 'rules'
      return {
        objectType: 'rule', objectId: `order:${change.categoryKey}:${tierName}`, action: 'updated',
        before: { categoryKey: change.categoryKey, isOverride: change.isOverride, rules: tier(before) },
        after: { categoryKey: change.categoryKey, isOverride: change.isOverride, rules: tier(after) }, note,
      }
    }
    case 'rule_draft_discarded': {
      const draft = before.rules.find((r) => r.ruleKey === change.ruleKey && r.status === 'draft') ?? null
      return { objectType: 'rule', objectId: change.ruleKey, action: 'ended', before: draft, after: null, note: 'Draft discarded' }
    }
    case 'policy_saved': {
      const previous = before.policies.find((p) => p.policyId === change.policy.policyId) ?? null
      return { objectType: 'policy', objectId: change.policy.policyId, action: previous ? 'updated' : 'created', before: previous, after: change.policy, note }
    }
    case 'category_updated': {
      const pick = (d: Dataset) => {
        const c = d.categories.find((x) => x.categoryKey === change.categoryKey)
        return c ? { categoryKey: c.categoryKey, label: c.label, defaultPolicyId: c.defaultPolicyId, required: c.required } : null
      }
      return { objectType: 'policy', objectId: `category:${change.categoryKey}`, action: 'updated', before: pick(before), after: pick(after), note }
    }
    case 'group_saved': {
      const previous = before.groups.filter((g) => g.groupId === change.group.groupId).sort((a, b) => (a.validFrom < b.validFrom ? 1 : -1))[0] ?? null
      return { objectType: 'group', objectId: change.group.groupId, action: previous ? 'updated' : 'created', before: previous, after: change.group, note }
    }
    case 'group_picks_changed': {
      const { include, exclude, remove } = change
      return { objectType: 'group_pick', objectId: change.groupId, action: 'updated', before: null, after: { include, exclude, remove }, note }
    }
  }
}

export function changeEntry(before: Dataset, after: Dataset, change: Change, actorId: Id, at: string): ChangeLogEntry {
  return { changeId: newId('chg'), at, actorId, causedBy: null, ...describe(before, after, change) }
}

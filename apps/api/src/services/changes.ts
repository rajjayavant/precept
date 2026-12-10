// The single write path. Every change to employees, rules, groups or picks goes through
// applyAndReconcile: validate, apply, recompute assignments from the effective date up to
// today, and write source rows, assignment rows and the change log in one atomic batch.
import {
  buildAssignmentTimeline, effectiveDateOf, impactedEmployees, preview, planTimelineWrites, ruleVersionId,
  type AssignmentDiff, type Change, type ChangeLogEntry, type Employee, type EmployeeChanges, type Group, type ISODate, type Id, type Rule,
} from '@hr/core'
import { newId, statements as st, type Repository, type SqlClient } from '@hr/db'
import { notFound } from '../lib/errors'
import { assignmentStatements, noWrites, type AssignmentWrites } from './assignment-writes'
import { changeEntry } from './change-entry'
import { checkChange } from './check-change'
import type { DatasetService } from './dataset'
import { sourceStatements } from './source-writes'

export interface WriteResult { change: ChangeLogEntry; diffs: AssignmentDiff[]; writes: AssignmentWrites }
export type RuleInput = Omit<Rule, 'ruleId' | 'version' | 'createdAt' | 'createdBy' | 'ruleKey'> & { ruleKey?: Id }
export type GroupInput = Omit<Group, 'groupId'> & { groupId?: Id }

interface Deps { db: SqlClient; repo: Repository; dataset: DatasetService; today: () => ISODate }

export function changeService({ db, repo, dataset, today }: Deps) {
  async function applyAndReconcile(change: Change, actorId: Id): Promise<WriteResult> {
    const before = await dataset.load()
    const after = checkChange(before, change)
    const diffs = preview(before, change)
    const at = new Date().toISOString()
    const entry = changeEntry(before, after, change, actorId, at)
    const batch = [st.insertChange(entry), ...sourceStatements(before, after)]

    let writes = noWrites()
    const effective = effectiveDateOf(change)
    const isDraft = (change.type === 'rule_saved' && change.rule.status === 'draft') || change.type === 'rule_draft_discarded'
    // Future-dated changes are applied by the daily time job when their date arrives.
    if (!isDraft && effective <= today()) {
      const ids = impactedEmployees(before, after, change)
      const existing = await repo.assignmentsFor(ids)
      const plan = planTimelineWrites(existing, buildAssignmentTimeline(after, ids, effective, today()), effective)
      const built = assignmentStatements(plan, existing, entry.changeId, actorId, at)
      batch.push(...built.statements)
      writes = built.writes
    }
    await db.batch(batch)
    return { change: entry, diffs, writes }
  }

  return {
    applyAndReconcile,
    addEmployee: (employee: Employee, actorId: Id) => applyAndReconcile({ type: 'employee_added', employee }, actorId),
    updateEmployee: (employeeId: Id, changes: EmployeeChanges, effectiveFrom: ISODate, actorId: Id) =>
      applyAndReconcile({ type: 'employee_updated', employeeId, changes, effectiveFrom }, actorId),
    /**
     * Without ruleKey: a new rule with a generated key (names need not be unique). With one: the
     * next version of that rule (404 if it does not exist). A pending draft is replaced in place.
     */
    async saveRule(input: RuleInput, actorId: Id) {
      const ruleKey = input.ruleKey ?? newId('rule')
      const latest = input.ruleKey ? (await repo.ruleVersions(input.ruleKey))[0] : undefined
      if (input.ruleKey && !latest) throw notFound(`Rule "${input.ruleKey}" not found`)
      const version = latest?.status === 'draft' ? latest.version : (latest?.version ?? 0) + 1
      const rule: Rule = { ...input, ruleKey, ruleId: ruleVersionId(ruleKey, version), version, createdBy: actorId, createdAt: new Date().toISOString() }
      return applyAndReconcile({ type: 'rule_saved', rule }, actorId)
    },
    reorderRules: (body: { categoryKey: string; isOverride: boolean; order: Id[]; effectiveFrom: ISODate }, actorId: Id) =>
      applyAndReconcile({ type: 'rules_reordered', ...body, actorId, at: new Date().toISOString() }, actorId),
    discardDraft: (ruleKey: Id, actorId: Id) => applyAndReconcile({ type: 'rule_draft_discarded', ruleKey, effectiveFrom: today() }, actorId),
    endRule: (ruleKey: Id, effectiveFrom: ISODate, actorId: Id) => applyAndReconcile({ type: 'rule_ended', ruleKey, effectiveFrom }, actorId),
    /** Without groupId: a new group (server-generated id), optionally with picks. With one: a new record of it. */
    async saveGroup(input: GroupInput, picks: { include: Id[]; exclude: Id[] }, actorId: Id) {
      const exists = input.groupId !== undefined && (await dataset.load()).groups.some((g) => g.groupId === input.groupId)
      if (input.groupId !== undefined && !exists) throw notFound(`Group "${input.groupId}" not found`)
      const group: Group = { ...input, groupId: input.groupId ?? newId('grp') }
      return applyAndReconcile({ type: 'group_saved', group, ...picks, actorId }, actorId)
    },
    changePicks: (groupId: Id, picks: { include: Id[]; exclude: Id[]; remove: Id[]; effectiveFrom: ISODate }, actorId: Id) =>
      applyAndReconcile({ type: 'group_picks_changed', groupId, ...picks, actorId }, actorId),
    /** Validates like a save, writes nothing. */
    async preview(change: Change): Promise<AssignmentDiff[]> {
      const data = await dataset.load()
      checkChange(data, change)
      return preview(data, change)
    },
  }
}
export type ChangeService = ReturnType<typeof changeService>

// The single write path. Every change to employees, rules, groups or picks goes through
// applyAndReconcile: validate, apply, recompute assignments from the effective date up to
// today, and write source rows, assignment rows and the change log in one atomic batch.
import {
  buildAssignmentTimeline, effectiveDateOf, impactedEmployees, preview, planTimelineWrites,
  type AssignmentDiff, type Change, type ChangeLogEntry, type Employee, type EmployeeChanges, type Group, type ISODate, type Id, type Rule,
} from '@hr/core'
import { statements as st, type Repository, type SqlClient } from '@hr/db'
import { assignmentStatements, noWrites, type AssignmentWrites } from './assignment-writes'
import { changeEntry } from './change-entry'
import { checkChange } from './check-change'
import type { DatasetService } from './dataset'
import { sourceStatements } from './source-writes'

export interface WriteResult { change: ChangeLogEntry; diffs: AssignmentDiff[]; writes: AssignmentWrites }
export type RuleInput = Omit<Rule, 'ruleId' | 'version' | 'createdAt' | 'createdBy'>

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
    const isDraft = change.type === 'rule_saved' && change.rule.status === 'draft'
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
    /** Creates v1, or the next version when the ruleKey already exists. */
    async saveRule(input: RuleInput, actorId: Id) {
      const latest = (await repo.ruleVersions(input.ruleKey))[0]
      const version = (latest?.version ?? 0) + 1
      const rule: Rule = { ...input, ruleId: `rule_${input.ruleKey}_v${version}`, version, createdBy: actorId, createdAt: new Date().toISOString() }
      return applyAndReconcile({ type: 'rule_saved', rule }, actorId)
    },
    endRule: (ruleKey: Id, effectiveFrom: ISODate, actorId: Id) => applyAndReconcile({ type: 'rule_ended', ruleKey, effectiveFrom }, actorId),
    saveGroup: (group: Group, actorId: Id) => applyAndReconcile({ type: 'group_saved', group }, actorId),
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

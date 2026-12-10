// The daily job: results change on dates nobody edits anything (tenure anniversaries,
// rule versions starting, dated records). Find those dates and sync the affected people.
import { buildAssignmentTimeline, findTimeTriggers, planTimelineWrites, type ChangeLogEntry, type ISODate, type Id, type TimeTrigger } from '@hr/core'
import { newId, statements as st, type Repository, type SqlClient } from '@hr/db'
import { assignmentStatements, noWrites, type AssignmentWrites } from './assignment-writes'
import type { DatasetService } from './dataset'

export interface TimeReconcileResult { triggers: TimeTrigger[]; change: ChangeLogEntry | null; writes: AssignmentWrites }

interface Deps { db: SqlClient; repo: Repository; dataset: DatasetService; today: () => ISODate }

export function timeReconcileService({ db, repo, dataset, today }: Deps) {
  return {
    /** Triggers in (from, to]; writes only for dates up to today (never materialise the future). */
    async run(from: ISODate, to: ISODate): Promise<TimeReconcileResult> {
      const data = await dataset.load()
      const triggers = findTimeTriggers(data, from, to)
      const limit = to < today() ? to : today()
      const firstDate = new Map<Id, ISODate>()
      for (const t of triggers) {
        if (t.date > limit) continue
        for (const id of t.employeeIds) if (!firstDate.has(id) || t.date < (firstDate.get(id) ?? t.date)) firstDate.set(id, t.date)
      }
      if (firstDate.size === 0) return { triggers, change: null, writes: noWrites() }

      const at = new Date().toISOString()
      const root: ChangeLogEntry = {
        changeId: newId('chg'), at, actorId: 'system', objectType: 'assignment', objectId: `time:${from}..${to}`,
        action: 'updated', before: null, causedBy: null,
        after: {
          from, to: limit, employees: [...firstDate.keys()].sort(),
          reasons: triggers.filter((t) => t.date <= limit).map((t) => ({ date: t.date, reason: t.reason, employeeIds: t.employeeIds })),
        },
        note: `Daily update, ${from} to ${limit}`,
      }
      const existing = await repo.assignmentsFor([...firstDate.keys()])
      const plan = { close: [] as { assignmentId: Id; validTo: ISODate }[], remove: [] as Id[], open: [] as ReturnType<typeof buildAssignmentTimeline> }
      for (const [id, date] of [...firstDate].sort(([a], [b]) => (a < b ? -1 : 1))) {
        const p = planTimelineWrites(existing.filter((a) => a.employeeId === id), buildAssignmentTimeline(data, [id], date, limit), date)
        plan.close.push(...p.close)
        plan.remove.push(...p.remove)
        plan.open.push(...p.open)
      }
      const built = assignmentStatements(plan, existing, root.changeId, 'system', at)
      if (built.statements.length === 0) return { triggers, change: null, writes: noWrites() }
      await db.batch([st.insertChange(root), ...built.statements])
      return { triggers, change: root, writes: built.writes }
    },
  }
}
export type TimeReconcileService = ReturnType<typeof timeReconcileService>

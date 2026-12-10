// Turn a timeline plan into SQL: every close/remove/open gets its own change_log entry
// (assigned / unassigned) caused by the change that triggered it.
import type { Assignment, ChangeLogEntry, Id, ISODate, TimelinePlan } from '@hr/core'
import { newId, statements as st, type SqlStatement } from '@hr/db'

export interface AssignmentWrites {
  opened: Assignment[]
  closed: { assignmentId: Id; employeeId: Id; policyId: Id; validTo: ISODate }[]
  removed: { assignmentId: Id; employeeId: Id; policyId: Id }[]
}

export const noWrites = (): AssignmentWrites => ({ opened: [], closed: [], removed: [] })

export function assignmentStatements(
  plan: TimelinePlan, existing: readonly Assignment[], causedBy: Id, actorId: Id, at: string,
): { statements: SqlStatement[]; writes: AssignmentWrites } {
  const out: SqlStatement[] = []
  const writes = noWrites()
  const byId = new Map(existing.map((a) => [a.assignmentId, a]))
  const log = (objectId: Id, action: ChangeLogEntry['action'], before: unknown, after: unknown, note: string | null): ChangeLogEntry => {
    const entry: ChangeLogEntry = { changeId: newId('chg'), at, actorId, objectType: 'assignment', objectId, action, before, after, causedBy, note }
    out.push(st.insertChange(entry))
    return entry
  }

  for (const assignmentId of plan.remove) {
    const row = byId.get(assignmentId)
    if (!row) continue
    log(assignmentId, 'unassigned', row, null, 'Replanned from the effective date')
    out.push(st.deleteAssignment(assignmentId))
    writes.removed.push({ assignmentId, employeeId: row.employeeId, policyId: row.policyId })
  }
  for (const { assignmentId, validTo } of plan.close) {
    const row = byId.get(assignmentId)
    if (!row) continue
    log(assignmentId, 'unassigned', row, { ...row, validTo }, `Ends ${validTo}`)
    out.push(st.closeAssignment(assignmentId, validTo))
    writes.closed.push({ assignmentId, employeeId: row.employeeId, policyId: row.policyId, validTo })
  }
  for (const segment of plan.open) {
    const assignmentId = newId('asg')
    const entry = log(assignmentId, 'assigned', null, null, segment.reason)
    const assignment: Assignment = { ...segment, assignmentId, changeId: entry.changeId }
    out[out.length - 1] = st.insertChange({ ...entry, after: assignment })
    out.push(st.insertAssignment(assignment))
    writes.opened.push(assignment)
  }
  return { statements: out, writes }
}

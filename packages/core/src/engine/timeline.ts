// Materialised history: dated segments of who had which policy, and the writes that
// bring stored assignments in line with them.
import type { Assignment, Dataset, ISODate, Id } from '../types/domain'
import { byKey, sortedBy, uniqueSorted } from '../lib/sort'
import { resolve } from './resolve'
import { findTimeTriggers } from './triggers'

export type AssignmentSegment = Omit<Assignment, 'assignmentId' | 'changeId'>

export interface TimelinePlan {
  close: { assignmentId: Id; validTo: ISODate }[]
  remove: Id[]
  open: AssignmentSegment[]
}

const segmentKey = (s: Pick<Assignment, 'employeeId' | 'policyId' | 'via' | 'ruleId'>) =>
  `${s.employeeId}|${s.policyId}|${s.via}|${s.ruleId ?? ''}`

/**
 * Segments for the employees between `from` and `to` (inclusive). Results are resolved at
 * `from` and at every time-trigger date, and consecutive identical results (same policy,
 * via and ruleId) are merged. A segment still running at `to` has validTo null.
 */
export function buildAssignmentTimeline(data: Dataset, employeeIds: readonly Id[], from: ISODate, to: ISODate): AssignmentSegment[] {
  const ids = uniqueSorted(employeeIds)
  if (ids.length === 0 || to < from) return []
  const dates = uniqueSorted([from, ...findTimeTriggers(data, from, to).map((t) => t.date)])
  const open = new Map<string, AssignmentSegment>()
  const done: AssignmentSegment[] = []

  for (const date of dates) {
    const seen = new Set<string>()
    for (const result of resolve(data, ids, date)) {
      for (const p of result.employed ? result.policies : []) {
        const segment: AssignmentSegment = {
          employeeId: result.employeeId, policyId: p.policyId, categoryKey: p.categoryKey,
          validFrom: date, validTo: null, via: p.via, ruleId: p.ruleId, reason: p.explanation.summary,
        }
        const key = segmentKey(segment)
        seen.add(key)
        if (!open.has(key)) open.set(key, segment)
      }
    }
    for (const [key, segment] of open) {
      if (seen.has(key)) continue
      done.push({ ...segment, validTo: date })
      open.delete(key)
    }
  }
  return sortedBy([...done, ...open.values()],
    byKey((s) => s.employeeId), byKey((s) => s.validFrom), byKey((s) => s.categoryKey), byKey((s) => s.policyId))
}

const sameSegment = (a: AssignmentSegment, b: AssignmentSegment) =>
  segmentKey(a) === segmentKey(b) && a.validFrom === b.validFrom && a.validTo === b.validTo

/**
 * Writes that make `existing` (the stored rows of the replanned employees) match `timeline`
 * from `from` onwards. Rows starting on or after `from` are removed unless the timeline has
 * the identical segment; a row spanning `from` is kept (or its end adjusted) if the timeline
 * continues it, else closed at `from`. Idempotent.
 */
export function planTimelineWrites(existing: readonly Assignment[], timeline: readonly AssignmentSegment[], from: ISODate): TimelinePlan {
  const covered = new Set<AssignmentSegment>()
  const close: TimelinePlan['close'] = []
  const remove: Id[] = []

  for (const row of sortedBy(existing, byKey((a) => a.assignmentId))) {
    if (row.validFrom >= from) {
      const same = timeline.find((s) => !covered.has(s) && sameSegment(s, row))
      if (same) covered.add(same)
      else remove.push(row.assignmentId)
      continue
    }
    if (row.validTo !== null && row.validTo <= from) continue // history before the window
    const continued = timeline.find((s) => !covered.has(s) && s.validFrom === from && segmentKey(s) === segmentKey(row))
    if (continued && continued.validTo === row.validTo) covered.add(continued)
    else if (continued && continued.validTo !== null) {
      covered.add(continued)
      close.push({ assignmentId: row.assignmentId, validTo: continued.validTo })
    } else close.push({ assignmentId: row.assignmentId, validTo: from })
  }

  return {
    close,
    remove: uniqueSorted(remove),
    open: timeline.filter((s) => !covered.has(s)),
  }
}

// planAssignmentWrites: turn resolved results into the minimal close/open writes against
// stored assignments. Idempotent: applying the plan and planning again yields nothing.
import type { Assignment, ISODate, Id } from '../types/domain'
import type { ResolvedPolicy, ResolveResult, WritePlan } from '../types/engine'
import { isOnDate } from '../lib/dates'
import { byKey, sortedBy } from '../lib/sort'

const sameReason = (a: Assignment, p: ResolvedPolicy) => a.via === p.via && a.ruleId === p.ruleId

export function planAssignmentWrites(
  existing: readonly Assignment[], results: readonly ResolveResult[], effectiveFrom: ISODate,
): WritePlan {
  const close: WritePlan['close'] = []
  const open: WritePlan['open'] = []

  for (const result of results) {
    const current = sortedBy(
      existing.filter((a) => a.employeeId === result.employeeId && isOnDate(a.validFrom, a.validTo, effectiveFrom)),
      byKey((a) => a.assignmentId),
    )
    const keep = new Set<Id>()
    for (const p of result.employed ? result.policies : []) {
      const match = current.find((a) => a.policyId === p.policyId && sameReason(a, p) && !keep.has(a.assignmentId))
      if (match) {
        keep.add(match.assignmentId)
        continue
      }
      open.push({
        employeeId: result.employeeId, policyId: p.policyId, categoryKey: p.categoryKey,
        validFrom: effectiveFrom, validTo: null, via: p.via, ruleId: p.ruleId, reason: p.explanation.summary,
      })
    }
    // Everything else open on the date is no longer given (or given for a new reason): close it.
    for (const a of current) if (!keep.has(a.assignmentId)) close.push({ assignmentId: a.assignmentId, validTo: effectiveFrom })
  }

  return {
    close: sortedBy(close, byKey((c) => c.assignmentId)),
    open: sortedBy(open, byKey((o) => o.employeeId), byKey((o) => o.categoryKey), byKey((o) => o.policyId)),
  }
}

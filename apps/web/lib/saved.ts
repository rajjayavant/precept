import { toast } from 'sonner'
import type { WriteResult } from './types'

/** Policy changes recorded by a write (opened, closed and removed assignment rows). */
export const policyChangeCount = (r: WriteResult) => r.writes.opened.length + r.writes.closed.length + r.writes.removed.length

/** "Saved. 3 policy changes recorded" (or a future-dated note when nothing was written yet). */
export function savedMessage(r: WriteResult, what = 'Saved'): string {
  const n = policyChangeCount(r)
  if (n === 0 && r.diffs.length > 0) return `${what}. Policies change on ${r.diffs[0]?.effectiveFrom}; the daily update records them then`
  return `${what}. ${n} policy ${n === 1 ? 'change' : 'changes'} recorded`
}

export function savedToast(r: WriteResult, what?: string) {
  toast.success(savedMessage(r, what))
}

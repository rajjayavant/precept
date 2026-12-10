import type { ActivityItem } from './types'

const field = (v: unknown, key: string): unknown => (typeof v === 'object' && v !== null && key in v ? (v as Record<string, unknown>)[key] : undefined)

/**
 * Map each record to the change that created it, by a field of the logged `after` value
 * (validFrom for employee and group records, version for rules). Entries are newest first, so the
 * newest change wins (a draft replaced in place keeps its version).
 */
export function changesBy(entries: ActivityItem[], key: 'validFrom' | 'version'): Record<string, string> {
  const out: Record<string, string> = {}
  for (const e of entries) {
    const v = field(e.after, key)
    if ((typeof v === 'string' || typeof v === 'number') && !(String(v) in out) && e.action !== 'ended') out[String(v)] = e.changeId
  }
  return out
}

/** Pick changes for one person on one date: matched by effective date and the person's id. */
export function pickChange(entries: ActivityItem[], employeeId: string, date: string): string | undefined {
  return entries.find((e) => {
    if (field(e.after, 'employeeId') === employeeId && field(e.after, 'validFrom') === date) return true
    const named = ['include', 'exclude', 'remove'].some((k) => { const l = field(e.after, k); return Array.isArray(l) && l.includes(employeeId) })
    return named && e.note === `Effective ${date}`
  })?.changeId
}

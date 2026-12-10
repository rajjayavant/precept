import type { Employee } from '@hr/core'
import { Circle, CircleDot, CircleMinus, CirclePlus } from 'lucide-react'
import Link from 'next/link'
import { ViaBadge } from '@/components/policy/ViaBadge'
import { label, location } from '@/lib/format'
import type { StoredAssignment } from '@/lib/types'

type Item =
  | { kind: 'record'; date: string; record: Employee; first: boolean }
  | { kind: 'start' | 'end'; date: string; a: StoredAssignment }

const ICON = { record: CircleDot, start: CirclePlus, end: CircleMinus } as const
const TONE = { record: 'text-blue', start: 'text-success', end: 'text-fg-muted' } as const

/** Record changes and assignment starts/ends, newest first, as an ordered list. */
const LINK = 'whitespace-nowrap text-blue underline decoration-blue/50 hover:decoration-blue'

/** recordChanges: the change that created each record, keyed by the record's validFrom. */
export function HistoryTimeline({ history, assignments, recordChanges = {} }: { history: Employee[]; assignments: StoredAssignment[]; recordChanges?: Record<string, string> }) {
  const items: Item[] = [
    ...history.map((r, i) => ({ kind: 'record' as const, date: r.validFrom, record: r, first: i === 0 })),
    ...assignments.map((a) => ({ kind: 'start' as const, date: a.validFrom, a })),
    ...assignments.filter((a) => a.validTo).map((a) => ({ kind: 'end' as const, date: a.validTo ?? '', a })),
  ].sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : Number(x.kind === 'record') - Number(y.kind === 'record')))

  return (
    <ol className="relative space-y-1 border-l pl-6" aria-label="History, newest first">
      {items.map((it, i) => {
        const Icon = ICON[it.kind] ?? Circle
        return (
          <li key={i} className="relative rounded-md py-2">
            <Icon aria-hidden className={`absolute top-2.5 -left-[33px] size-4 bg-canvas ${TONE[it.kind]}`} />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <time dateTime={it.date} className="font-mono text-[13px] text-fg-muted">{it.date}</time>
              {it.kind === 'record' ? (
                <span className="font-medium text-fg">{it.first ? 'Hired' : 'Record updated'}{it.record.changeNote ? `: ${it.record.changeNote}` : ''}</span>
              ) : (
                <span className="text-fg">
                  <span className="font-medium">{it.kind === 'start' ? 'Assigned' : 'Ended'} {it.a.policyName}</span>{' '}
                  {it.kind === 'start' && <ViaBadge via={it.a.via} />}
                </span>
              )}
            </div>
            {it.kind === 'record' ? (
              <p className="text-caption text-fg-2">
                {it.record.title} (<span className="font-mono">{it.record.level}</span>), {it.record.department} · {location(it.record.workCity, it.record.workState, it.record.workCountry)} · {label(it.record.employmentType)}
                {recordChanges[it.record.validFrom] && <>{' '}<Link className={LINK} href={`/activity/${recordChanges[it.record.validFrom]}`}>View the change<span className="sr-only">: record from {it.date}</span></Link></>}
              </p>
            ) : (
              <p className="text-caption text-fg-2">
                {it.kind === 'start' ? it.a.reason : `No longer given from this date.`}
                {it.kind === 'start' && <>{' '}<Link className={LINK} href={`/activity/${it.a.changeId}`}>View the change<span className="sr-only">: assigned {it.a.policyName}</span></Link></>}
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}

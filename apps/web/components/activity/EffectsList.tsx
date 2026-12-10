import { ArrowRight, Minus, Plus, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import type { ChangeDetail } from '@/lib/types'

/** What the change did to people's policies, one block per person, in full sentences. */
export function EffectsList({ effects }: { effects: ChangeDetail['effects'] }) {
  if (effects.people.length === 0 && effects.other.length === 0) {
    return <p className="text-caption text-fg-muted">This change didn&apos;t move anyone&apos;s policies (yet). Future-dated changes are applied by the daily update.</p>
  }
  return (
    <div className="space-y-3">
      {effects.people.length > 0 && (
        <ul className="space-y-2">
          {effects.people.map((p) => (
            <li key={p.employeeId} className="rounded-lg border bg-canvas p-3">
              <p className="font-medium"><Link href={`/employees/${p.employeeId}`} className="text-fg underline decoration-border-control hover:decoration-fg">{p.name}</Link></p>
              <ul className="mt-1 space-y-0.5 text-caption text-fg-2">
                {p.switched.map((s) => <li key={s.category} className="flex gap-2"><ArrowRight aria-hidden className="mt-0.5 size-3.5 shrink-0 text-blue" />Switched {s.category} from {s.from} to {s.to}.</li>)}
                {p.gained.map((g) => <li key={`g-${g}`} className="flex gap-2"><Plus aria-hidden className="mt-0.5 size-3.5 shrink-0 text-success" />Gained {g}.</li>)}
                {p.lost.map((l) => <li key={`l-${l}`} className="flex gap-2"><Minus aria-hidden className="mt-0.5 size-3.5 shrink-0 text-danger" />Lost {l}.</li>)}
                {p.renewed.map((r) => <li key={`r-${r}`} className="flex gap-2"><RefreshCw aria-hidden className="mt-0.5 size-3.5 shrink-0 text-fg-muted" />Kept {r}, now for a new reason.</li>)}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {effects.other.length > 0 && (
        <details className="rounded-lg border bg-canvas p-3">
          <summary className="cursor-pointer text-caption font-medium text-fg-2">{effects.other.length} other records created by this change</summary>
          <ul className="mt-2 space-y-1 text-caption text-fg-2">{effects.other.map((o) => <li key={o.changeId}>{o.sentence}</li>)}</ul>
        </details>
      )}
    </div>
  )
}

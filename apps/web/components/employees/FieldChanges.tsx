import { ArrowRight } from 'lucide-react'
import { label } from '@/lib/format'
import { FIELD_LABEL, type FieldKey } from './EmployeeFields'

/** "Work state: TX → CA" for each edited field. */
export function FieldChanges({ changes, names }: { changes: { key: FieldKey; from: string | null; to: string | null }[]; names: Record<string, string> }) {
  const show = (k: FieldKey, v: string | null) => (v === null || v === '' ? 'empty' : k === 'managerId' ? names[v] ?? v : label(v))
  if (changes.length === 0) return <p className="text-caption text-fg-muted">No changes yet. Edit a field to see its effect here.</p>
  return (
    <div>
      <p className="text-micro text-fg-muted">You changed</p>
      <ul className="mt-1 space-y-1">
        {changes.map((c) => (
          <li key={c.key} className="flex flex-wrap items-center gap-1.5 text-caption">
            <span className="text-fg-2">{FIELD_LABEL[c.key]}:</span>
            <span className="text-fg-muted line-through decoration-fg-muted/60">{show(c.key, c.from)}</span>
            <ArrowRight role="img" aria-label="changes to" className="size-3.5 text-fg-muted" />
            <span className="font-medium text-fg">{show(c.key, c.to)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

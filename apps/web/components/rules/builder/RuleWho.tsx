'use client'
import { Button } from '@/components/ui/button'
import { ConditionBuilder } from './ConditionBuilder'
import type { Meta, Row } from './model'

export interface WhoState { mode: 'all' | 'any'; rows: Row[]; /** A nested condition kept as is (read-only). */ keptText: string | null }

/** The "Who" section: the shared condition builder, or a read-only nested condition that can be replaced. */
export function RuleWho({ value, onChange, meta, error }: { value: WhoState; onChange: (v: WhoState) => void; meta: Meta; error?: string }) {
  return (
    <section aria-labelledby="who-title" className="rounded-xl border bg-surface-1 p-4 sm:p-5">
      <h2 id="who-title" className="text-section">Who</h2>
      <p className="mt-0.5 mb-4 text-caption text-fg-muted">Describe the people this rule applies to.</p>
      {value.keptText !== null ? (
        <div className="rounded-lg border bg-canvas p-3">
          <p className="text-micro text-fg-muted">Current condition (too complex to edit here, kept as is)</p>
          <p className="mt-1 text-fg">{value.keptText}</p>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => onChange({ ...value, keptText: null, rows: [] })}>Replace with a new condition</Button>
        </div>
      ) : (
        <ConditionBuilder mode={value.mode} rows={value.rows} meta={meta} errorId={error ? 'condition-error' : undefined}
          onMode={(mode) => onChange({ ...value, mode })} onRows={(rows) => onChange({ ...value, rows })} />
      )}
      {error && <p id="condition-error" className="mt-2 text-caption text-danger">{error}</p>}
    </section>
  )
}

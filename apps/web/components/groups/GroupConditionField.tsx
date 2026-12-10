'use client'
import { ConditionBuilder } from '@/components/rules/builder/ConditionBuilder'
import type { Meta, Row } from '@/components/rules/builder/model'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export interface ConditionState { enabled: boolean; mode: 'all' | 'any'; rows: Row[]; /** Read-only text of a nested condition kept as is. */ keptText: string | null }

interface Props { value: ConditionState; onChange: (v: ConditionState) => void; meta: Meta; error?: string }

/** Hand-picked only, or a condition built with the rule builder's component. Nested conditions stay read-only. */
export function GroupConditionField({ value, onChange, meta, error }: Props) {
  return (
    <section aria-labelledby="who-title" className="rounded-xl border bg-surface-1 p-4 sm:p-5">
      <h2 id="who-title" className="text-section">Who&apos;s in</h2>
      <p className="mt-0.5 mb-4 text-caption text-fg-muted">People can join by matching conditions, by being picked by hand, or both.</p>
      <ToggleGroup type="single" variant="outline" value={value.enabled ? 'condition' : 'picked'} aria-label="How members are decided" className="mb-4 w-full max-w-full justify-start sm:w-fit"
        onValueChange={(v) => v && onChange({ ...value, enabled: v === 'condition' })}>
        <ToggleGroupItem value="picked" className="h-auto min-h-8 flex-1 px-3 py-1 whitespace-normal sm:flex-none data-[state=on]:border-blue data-[state=on]:bg-blue/12 data-[state=on]:text-fg">Hand-picked only</ToggleGroupItem>
        <ToggleGroupItem value="condition" className="h-auto min-h-8 flex-1 px-3 py-1 whitespace-normal sm:flex-none data-[state=on]:border-blue data-[state=on]:bg-blue/12 data-[state=on]:text-fg">People who match conditions</ToggleGroupItem>
      </ToggleGroup>
      {value.enabled && value.keptText !== null && (
        <div className="rounded-lg border bg-canvas p-3">
          <p className="text-micro text-fg-muted">Current condition (too complex to edit here)</p>
          <p className="mt-1 text-fg">{value.keptText}</p>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => onChange({ ...value, keptText: null, rows: [] })}>Replace with a new condition</Button>
        </div>
      )}
      {value.enabled && value.keptText === null && (
        <ConditionBuilder mode={value.mode} rows={value.rows} meta={meta} errorId={error ? 'group-condition-error' : undefined}
          onMode={(mode) => onChange({ ...value, mode })} onRows={(rows) => onChange({ ...value, rows })} />
      )}
      {error && <p id="group-condition-error" className="mt-2 text-caption text-danger">{error}</p>}
    </section>
  )
}

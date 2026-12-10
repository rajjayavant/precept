'use client'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ConditionRow } from './ConditionRow'
import { conditionSentence, newAttributeRow, type Meta, type Row } from './model'

interface Props { mode: 'all' | 'any'; rows: Row[]; meta: Meta; onMode: (m: 'all' | 'any') => void; onRows: (rows: Row[]) => void; errorId?: string }

/** ALL/ANY toggle, condition rows, add buttons, and the live readable sentence. */
export function ConditionBuilder({ mode, rows, meta, onMode, onRows, errorId }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span id="match-label" className="text-caption text-fg-2">People who match</span>
        <ToggleGroup type="single" variant="outline" value={mode} onValueChange={(v) => v && onMode(v === 'any' ? 'any' : 'all')} aria-labelledby="match-label">
          <ToggleGroupItem value="all" className="h-8 px-3 data-[state=on]:border-blue data-[state=on]:bg-blue/12 data-[state=on]:text-fg">All of these</ToggleGroupItem>
          <ToggleGroupItem value="any" className="h-8 px-3 data-[state=on]:border-blue data-[state=on]:bg-blue/12 data-[state=on]:text-fg">Any of these</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {rows.length > 0 && (
        <ol className="space-y-2" aria-label="Conditions">
          {rows.map((r, i) => (
            <ConditionRow key={i} row={r} index={i} meta={meta}
              onChange={(next) => onRows(rows.map((x, j) => (j === i ? next : x)))}
              onRemove={() => onRows(rows.filter((_, j) => j !== i))} />
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => onRows([...rows, newAttributeRow()])}><Plus aria-hidden />Add condition</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onRows([...rows, { kind: 'group', groupId: meta.groups[0]?.groupId ?? '' }])}><Plus aria-hidden />Member of a group</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onRows([...rows, { kind: 'people', employeeIds: [] }])}><Plus aria-hidden />Specific people</Button>
      </div>
      <div className="rounded-lg border bg-canvas p-3" aria-live="polite" aria-describedby={errorId}>
        <p className="text-micro text-fg-muted">Reads as</p>
        <p className="mt-1 text-fg">{conditionSentence(mode, rows, meta)}</p>
      </div>
    </div>
  )
}

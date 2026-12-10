'use client'
import { Plus, X } from 'lucide-react'
import { SelectField } from '@/components/form/SelectField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export type SettingType = 'text' | 'number' | 'yes_no'
export interface SettingRow { id: string; key: string; type: SettingType; value: string }
export type SettingValue = string | number | boolean | null

let next = 0
export const newRow = (): SettingRow => ({ id: `s${++next}`, key: '', type: 'text', value: '' })

export function toRows(settings: Record<string, unknown>): SettingRow[] {
  return Object.entries(settings).map(([key, v]) => ({
    id: `s${++next}`, key,
    type: typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'yes_no' : 'text',
    value: typeof v === 'boolean' ? (v ? 'yes' : 'no') : typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? ''),
  }))
}

/** Rows to a settings object, or the first problem in plain words. */
export function fromRows(rows: SettingRow[]): { settings: Record<string, SettingValue>; error: string | null } {
  const settings: Record<string, SettingValue> = {}
  for (const [i, r] of rows.entries()) {
    const key = r.key.trim()
    if (!key) { if (r.value.trim()) return { settings, error: `Setting ${i + 1} needs a name.` }; continue }
    if (key in settings) return { settings, error: `“${key}” appears twice.` }
    if (r.type === 'number') {
      const n = Number(r.value)
      if (r.value.trim() === '' || Number.isNaN(n)) return { settings, error: `“${key}” must be a number.` }
      settings[key] = n
    } else settings[key] = r.type === 'yes_no' ? r.value === 'yes' : r.value
  }
  return { settings, error: null }
}

const TYPES = [{ value: 'text', label: 'Text' }, { value: 'number', label: 'Number' }, { value: 'yes_no', label: 'Yes / no' }]

/** Labelled name / type / value rows instead of a JSON box. */
export function SettingsEditor({ rows, onChange, idPrefix }: { rows: SettingRow[]; onChange: (rows: SettingRow[]) => void; idPrefix: string }) {
  const set = (id: string, patch: Partial<SettingRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-caption font-medium text-fg-2">Settings</legend>
      <p className="text-caption text-fg-muted">What the policy actually grants, e.g. days per year or provider. Rules never read these.</p>
      {rows.length === 0 && <p className="text-caption text-fg-muted">No settings yet.</p>}
      <ol className="space-y-2">
        {rows.map((r, i) => {
          const id = `${idPrefix}-${r.id}`
          return (
            <li key={r.id} className="grid grid-cols-1 items-end gap-2 rounded-lg border bg-canvas p-2 sm:grid-cols-[1fr_8rem_1fr_auto]">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${id}-key`} className="text-caption text-fg-2">Setting {i + 1}: name</label>
                <Input id={`${id}-key`} value={r.key} placeholder="daysPerYear" onChange={(e) => set(r.id, { key: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`${id}-type`} className="text-caption text-fg-2">Type</label>
                <SelectField id={`${id}-type`} value={r.type} options={TYPES}
                  onChange={(v) => set(r.id, { type: v as SettingType, value: v === 'yes_no' ? 'yes' : r.value })} />
              </div>
              <div className="flex flex-col gap-1">
                {r.type === 'yes_no' ? (
                  <>
                    <label htmlFor={`${id}-value`} className="text-caption text-fg-2">Value</label>
                    <SelectField id={`${id}-value`} value={r.value} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} onChange={(v) => set(r.id, { value: v })} />
                  </>
                ) : (
                  <>
                    <label htmlFor={`${id}-value`} className="text-caption text-fg-2">Value</label>
                    <Input id={`${id}-value`} value={r.value} inputMode={r.type === 'number' ? 'decimal' : undefined} onChange={(e) => set(r.id, { value: e.target.value })} />
                  </>
                )}
              </div>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove setting ${r.key || i + 1}`} onClick={() => onChange(rows.filter((x) => x.id !== r.id))}><X aria-hidden /></Button>
            </li>
          )
        })}
      </ol>
      <Button type="button" variant="secondary" size="sm" onClick={() => onChange([...rows, newRow()])}><Plus aria-hidden />Add setting</Button>
    </fieldset>
  )
}

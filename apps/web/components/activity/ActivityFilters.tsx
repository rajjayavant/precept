'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { EmployeeCombobox } from '@/components/form/EmployeeCombobox'
import { Field } from '@/components/form/Field'
import { SelectField } from '@/components/form/SelectField'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { OBJECT_TYPE_LABEL } from '@/lib/activity'
import type { ActivityFilter, Person } from '@/lib/types'

interface Props { value: ActivityFilter; people: Person[]; actors: { userId: string; name: string }[] }
const ALL = 'all'

/** Filters live in the URL, so a filtered view can be shared. */
export function ActivityFilters({ value, people, actors }: Props) {
  const router = useRouter()
  const path = usePathname()
  const [f, setF] = useState(value)
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<ActivityFilter>) => setF({ ...f, ...patch })
  const apply = (next: ActivityFilter) => {
    if ((next.from && !isIsoDate(next.from)) || (next.to && !isIsoDate(next.to))) { setError('Dates must be YYYY-MM-DD.'); return }
    setError(null)
    const q = new URLSearchParams(Object.entries({ ...next, cursor: undefined }).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString()
    router.push(q ? `${path}?${q}` : path)
  }
  const active = Object.entries(value).some(([k, v]) => k !== 'cursor' && v)
  return (
    <form className="rounded-xl border bg-surface-1 p-4" aria-label="Filter activity" onSubmit={(e) => { e.preventDefault(); apply(f) }}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Field id="f-type" label="What changed">
          <SelectField id="f-type" value={f.objectType ?? ALL} onChange={(v) => set({ objectType: v === ALL ? undefined : (v as ActivityFilter['objectType']), objectId: undefined })}
            options={[{ value: ALL, label: 'Everything' }, ...Object.entries(OBJECT_TYPE_LABEL).map(([v, l]) => ({ value: v, label: l }))]} />
        </Field>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label id="f-person-label" className="text-caption font-medium text-fg-2">Person</Label>
          <EmployeeCombobox id="f-person" labelledBy="f-person-label" people={people} value={f.employeeId ? [f.employeeId] : []} noneLabel="Anyone" allowNone
            onChange={(ids) => set({ employeeId: ids[0] })} />
        </div>
        <Field id="f-actor" label="Changed by">
          <SelectField id="f-actor" value={f.actorId ?? ALL} onChange={(v) => set({ actorId: v === ALL ? undefined : v })}
            options={[{ value: ALL, label: 'Anyone' }, ...actors.map((a) => ({ value: a.userId, label: a.name }))]} />
        </Field>
        <Field id="f-from" label="From"><DateInput id="f-from" value={f.from ?? ''} optional onChange={(v) => set({ from: v || undefined })} /></Field>
        <Field id="f-to" label="To"><DateInput id="f-to" value={f.to ?? ''} optional onChange={(v) => set({ to: v || undefined })} /></Field>
      </div>
      {error && <p role="alert" className="mt-2 text-caption text-danger">{error}</p>}
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {active && <Button type="button" variant="ghost" onClick={() => { setF({}); apply({}) }}>Clear filters</Button>}
        <Button type="submit" variant="secondary">Apply filters</Button>
      </div>
    </form>
  )
}

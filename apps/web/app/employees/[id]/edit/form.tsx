'use client'
import type { AssignmentDiff, Employee, EmployeeChanges } from '@hr/core'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { DiffList } from '@/components/diff/DiffList'
import { PendingChangesCard } from '@/components/diff/PendingChangesCard'
import { EmployeeFields, FIELD_KEYS, toRecord, valuesOf, type FieldKey, type FieldValues } from '@/components/employees/EmployeeFields'
import { FieldChanges } from '@/components/employees/FieldChanges'
import { ActionBar } from '@/components/form/ActionBar'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { LiveStatus } from '@/components/form/ErrorSummary'
import { describedBy, Field, FormSection } from '@/components/form/Field'
import { Button } from '@/components/ui/button'
import { useTourRunning, useTourStep } from '@/components/tour/tour-context'
import { TourGuard } from '@/components/tour/TourGuard'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { errorMessage, fieldErrors } from '@/lib/errors'
import type { AttributeMeta, Person } from '@/lib/types'
import { validateEmployeeFields } from './validate'

interface Props { record: Employee; today: string; attributes: AttributeMeta[]; people: Person[]; policyNames: Record<string, string> }

export function EditForm({ record, today, attributes, people, policyNames }: Props) {
  const router = useRouter()
  const [values, setValues] = useState<FieldValues>(valuesOf(record))
  const [effectiveFrom, setEffectiveFrom] = useState(today)
  const [note, setNote] = useState('')
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const names = { ...policyNames, ...Object.fromEntries(people.map((p) => [p.employeeId, p.name])) }

  const next = toRecord(values)
  const edited = FIELD_KEYS.filter((k) => next[k] !== record[k]).map((k: FieldKey) => ({ key: k, from: record[k], to: next[k] }))
  const changes = (): EmployeeChanges => ({ ...Object.fromEntries(edited.map((c) => [c.key, c.to])), ...(note.trim() ? { changeNote: note.trim() } : {}) })

  const check = () => {
    const errs = validateEmployeeFields(values)
    if (!isIsoDate(effectiveFrom)) errs.effectiveFrom = 'Enter a date as YYYY-MM-DD.'
    setErrors(errs)
    setStatus(Object.keys(errs).length ? 'Fix the highlighted fields first.' : null)
    return Object.keys(errs).length === 0
  }
  async function run(fn: () => Promise<void>) {
    if (!check()) return
    setBusy(true)
    try { await fn() } catch (e) { setErrors(fieldErrors(e)); setStatus(errorMessage(e)) } finally { setBusy(false) }
  }
  const preview = () => run(async () => {
    const d = await api.preview({ type: 'employee_updated', employeeId: record.employeeId, changes: changes(), effectiveFrom })
    setDiffs(d)
    setStatus(d.length === 0 ? "Preview ready: no one's policies would change." : `Preview ready: ${d.length} ${d.length === 1 ? 'person is' : 'people are'} affected.`)
  })
  const save = () => run(async () => {
    const r = await api.updateEmployee(record.employeeId, changes(), effectiveFrom)
    const n = r.writes.opened.length + r.writes.closed.length + r.writes.removed.length
    const msg = n > 0 ? `Saved. ${n} policy ${n === 1 ? 'change' : 'changes'} recorded` : 'Saved. Policy changes will be recorded on the effective date'
    setDiffs(r.diffs); setStatus(msg)
    toast.success(msg, { action: { label: 'View', onClick: () => router.push(`/employees/${record.employeeId}`) } })
    router.refresh()
  })
  const edit = (v: FieldValues) => { setValues(v); setDiffs(null) }

  // Guided tour: a step may fill fields (local state only) or run a preview. Never a save. When the
  // tour ends, everything it touched goes back to the saved record.
  const tourStep = useTourStep()
  const touring = useTourRunning()
  const tourTouched = useRef(false)
  const [tourPreview, setTourPreview] = useState(0)
  useEffect(() => {
    if (!tourStep) return
    const patch = Object.fromEntries(Object.entries(tourStep.formPatch ?? {}).filter(([k]) => (FIELD_KEYS as readonly string[]).includes(k)))
    if (Object.keys(patch).length) { tourTouched.current = true; setValues((v) => ({ ...v, ...patch })); setDiffs(null) }
    if (tourStep.action === 'preview') { tourTouched.current = true; setTourPreview((n) => n + 1) }
  }, [tourStep?.id]) // only when the step changes, not on every render
  // Runs after the render that applied the step's values, so the preview sees them.
  useEffect(() => {
    if (tourPreview) void preview()
  }, [tourPreview]) // preview() is recreated each render; this should run once per request
  useEffect(() => {
    if (touring || !tourTouched.current) return
    tourTouched.current = false
    setValues(valuesOf(record)); setEffectiveFrom(today); setNote(''); setDiffs(null); setErrors({}); setStatus(null)
  }, [touring, record, today])

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]">
      <form className="min-w-0 space-y-4" onSubmit={(e) => { e.preventDefault(); if (!touring) save() }} noValidate>
        <EmployeeFields values={values} onChange={edit} attributes={attributes} people={people} selfId={record.employeeId} errors={errors} />
        <FormSection title="When" description="The date the new details start to apply.">
          <Field id="effectiveFrom" label="Effective from" hint="Type YYYY-MM-DD or use the calendar" error={errors.effectiveFrom}>
            <DateInput id="effectiveFrom" value={effectiveFrom} onChange={(v) => { setEffectiveFrom(v); setDiffs(null) }}
              describedBy={describedBy('effectiveFrom', errors.effectiveFrom, 'hint')} invalid={!!errors.effectiveFrom} />
          </Field>
          <Field id="changeNote" label="Note (optional)" hint="Shown in their history, e.g. Relocated to Los Angeles">
            <Input id="changeNote" value={note} onChange={(e) => setNote(e.target.value)} aria-describedby="changeNote-hint" />
          </Field>
        </FormSection>
        <LiveStatus message={status} errors={Object.values(errors)} />
        <ActionBar note={edited.length === 0 ? 'Change a field to enable preview and save.' : `${edited.length} field${edited.length === 1 ? '' : 's'} changed`}>
          <Button type="button" variant="ghost" disabled={edited.length === 0 || busy} onClick={preview}>Preview changes</Button>
          <TourGuard><Button type="submit" disabled={edited.length === 0 || busy}>Save changes</Button></TourGuard>
        </ActionBar>
      </form>
      <PendingChangesCard ready={diffs !== null}>
        <FieldChanges changes={edited} names={names} />
        <div className="border-t border-subtle pt-4">
          <p className="mb-2 text-micro text-fg-muted">Effect on policies</p>
          {diffs ? <DiffList diffs={diffs} focusId={record.employeeId} names={names} /> : <p className="text-caption text-fg-muted">Choose “Preview changes” to see which policies switch, start or stop.</p>}
        </div>
      </PendingChangesCard>
    </div>
  )
}

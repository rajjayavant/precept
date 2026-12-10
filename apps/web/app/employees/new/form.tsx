'use client'
import type { AssignmentDiff, Employee } from '@hr/core'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { DiffList } from '@/components/diff/DiffList'
import { PendingChangesCard } from '@/components/diff/PendingChangesCard'
import { EmployeeFields, toRecord, type FieldValues } from '@/components/employees/EmployeeFields'
import { ActionBar } from '@/components/form/ActionBar'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { LiveStatus } from '@/components/form/ErrorSummary'
import { describedBy, Field, FormSection } from '@/components/form/Field'
import { Button } from '@/components/ui/button'
import { TourGuard } from '@/components/tour/TourGuard'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { errorMessage, fieldErrors } from '@/lib/errors'
import { formatDate, slug } from '@/lib/format'
import type { AttributeMeta, Person } from '@/lib/types'
import { validateEmployeeFields } from '../[id]/edit/validate'

const START: FieldValues = {
  level: 'IC2', department: '', employmentType: 'full_time', payType: 'salaried', workCountry: 'US', workState: '',
  workCity: '', workArrangement: 'onsite', homeCountry: 'US', homeState: '', managerId: '', status: 'active', legalEntity: 'Foresight Inc.',
}
type Basics = { name: string; email: string; title: string; joinDate: string }

/** emp_ana_lopez, or emp_ana_lopez_2 when someone with the same name already has that id. */
function uniqueId(base: string, people: Person[]): string {
  const taken = new Set(people.map((p) => p.employeeId))
  let id = base
  for (let n = 2; taken.has(id); n++) id = `${base}_${n}`
  return id
}

export function NewEmployeeForm({ today, attributes, people }: { today: string; attributes: AttributeMeta[]; people: Person[] }) {
  const router = useRouter()
  const [values, setValues] = useState(START)
  const [basics, setBasics] = useState<Basics>({ name: '', email: '', title: '', joinDate: today })
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const id = uniqueId(`emp_${slug(basics.name) || 'new'}`, people)
  const names = Object.fromEntries(people.map((p) => [p.employeeId, p.name]))
  const namesake = basics.name.trim() ? people.find((p) => p.name.trim().toLowerCase() === basics.name.trim().toLowerCase()) : undefined

  const employee = (): Employee => ({
    ...toRecord(values), employeeId: id, validFrom: basics.joinDate < today ? basics.joinDate : today, validTo: null,
    name: basics.name.trim(), email: basics.email.trim(), title: basics.title.trim(), joinDate: basics.joinDate,
    exitDate: null, status: basics.joinDate > today ? 'pre_hire' : 'active', custom: {}, changeNote: 'Hired',
  })
  const check = () => {
    const errs = validateEmployeeFields(values)
    if (!basics.name.trim()) errs.name = 'Enter their full name.'
    if (!/^\S+@\S+\.\S+$/.test(basics.email.trim())) errs.email = 'Enter a work email, like ana@company.com.'
    if (!basics.title.trim()) errs.title = 'Enter a job title.'
    if (!isIsoDate(basics.joinDate)) errs.joinDate = 'Enter a start date as YYYY-MM-DD.'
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
    const d = await api.preview({ type: 'employee_added', employee: employee() })
    setDiffs(d)
    setStatus(`Preview ready: ${d.find((x) => x.employeeId === id)?.gained.length ?? 0} policies will be assigned.`)
  })
  const save = () => run(async () => {
    const r = await api.addEmployee(employee())
    const n = r.diffs.find((d) => d.employeeId === id)?.gained.length ?? 0
    const future = basics.joinDate > today
    const policies = `${n} ${n === 1 ? 'policy' : 'policies'}`
    const msg = `New employee created. ${future ? `${policies} will be assigned on ${formatDate(basics.joinDate)}.` : `${policies} added.`}`
    setSaved(true)
    // Open their page first (as of the start date for a future hire, so the policies show), then confirm.
    router.push(`/employees/${id}${future ? `?date=${basics.joinDate}` : ''}`)
    toast.success(msg)
  })
  const setBasic = (k: keyof Basics) => (v: string) => { setBasics({ ...basics, [k]: v }); setDiffs(null) }
  const nameHint = namesake ? `${namesake.name} is already on record. That's fine if this is a different person; the work email must be new.` : undefined
  const text = (k: Exclude<keyof Basics, 'joinDate'>, label: string, type = 'text', hint?: string) => (
    <Field id={k} label={label} hint={hint} error={errors[k]}>
      <Input id={k} type={type} value={basics[k]} onChange={(e) => setBasic(k)(e.target.value)} autoComplete="off"
        aria-describedby={describedBy(k, errors[k], hint)} aria-invalid={!!errors[k] || undefined} aria-required />
    </Field>
  )

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]">
      <form className="min-w-0 space-y-4" onSubmit={(e) => { e.preventDefault(); save() }} noValidate>
        <FormSection title="Who" description="Their name, contact and start date.">
          {text('name', 'Full name', 'text', nameHint)}
          {text('email', 'Work email', 'email')}
          {text('title', 'Job title')}
          <Field id="joinDate" label="Start date" hint="Type YYYY-MM-DD or use the calendar" error={errors.joinDate}>
            <DateInput id="joinDate" value={basics.joinDate} onChange={setBasic('joinDate')} describedBy={describedBy('joinDate', errors.joinDate, 'hint')} invalid={!!errors.joinDate} />
          </Field>
        </FormSection>
        <EmployeeFields values={values} onChange={(v) => { setValues(v); setDiffs(null) }} attributes={attributes} people={people} errors={errors} hideStatus />
        <LiveStatus message={status} errors={Object.values(errors)} />
        <ActionBar>
          <Button type="button" variant="ghost" disabled={busy || saved} onClick={preview}>Preview policies</Button>
          <TourGuard><Button type="submit" disabled={busy || saved}>Add employee</Button></TourGuard>
        </ActionBar>
      </form>
      <PendingChangesCard>
        {diffs ? (
          <>
            <p className="text-caption text-fg-2">These policies will be assigned on their start date, {formatDate(basics.joinDate)}.</p>
            <DiffList diffs={diffs} focusId={id} names={names} />
          </>
        ) : <p className="text-caption text-fg-muted">Fill in the form and choose “Preview policies” to see what {basics.name.trim() || 'they'} will get.</p>}
      </PendingChangesCard>
    </div>
  )
}

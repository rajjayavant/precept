'use client'
import type { AssignmentDiff, Employee } from '@hr/core'
import Link from 'next/link'
import { useState } from 'react'
import { ViaBadge } from '../../../components/Badges'
import { EmployeeFields, toRecord, type FieldValues } from '../../../components/EmployeeFields'
import { ErrorNotice } from '../../../components/ErrorNotice'
import { api } from '../../../lib/api'
import { formatDate, slug } from '../../../lib/format'
import type { AttributeMeta, Person, WriteResult } from '../../../lib/types'

const START: FieldValues = {
  level: 'IC2', department: '', employmentType: 'full_time', payType: 'salaried', workCountry: 'US', workState: '',
  workCity: '', workArrangement: 'onsite', homeCountry: 'US', homeState: '', managerId: '', status: 'active', legalEntity: 'Foresight Inc.',
}

export function NewEmployeeForm({ today, attributes, people }: { today: string; attributes: AttributeMeta[]; people: Person[] }) {
  const [values, setValues] = useState(START)
  const [basics, setBasics] = useState({ name: '', email: '', title: '', joinDate: today })
  const [diff, setDiff] = useState<AssignmentDiff | null>(null)
  const [saved, setSaved] = useState<WriteResult | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const complete = basics.name.trim() && basics.email.trim() && basics.title.trim() && values.department.trim() && basics.joinDate
  const employee = (): Employee => ({
    ...toRecord(values),
    employeeId: `emp_${slug(basics.name)}`,
    validFrom: basics.joinDate < today ? basics.joinDate : today,
    validTo: null,
    name: basics.name.trim(), email: basics.email.trim(), title: basics.title.trim(), joinDate: basics.joinDate,
    exitDate: null, status: basics.joinDate > today ? 'pre_hire' : 'active', custom: {}, changeNote: 'Hired',
  })
  const setBasic = (k: keyof typeof basics) => (e: { target: { value: string } }) => { setBasics({ ...basics, [k]: e.target.value }); setDiff(null) }

  async function run<T>(fn: () => Promise<T>, done: (v: T) => void) {
    setBusy(true); setError(null)
    try { done(await fn()) } catch (e) { setError(e) } finally { setBusy(false) }
  }
  const mine = (diffs: AssignmentDiff[]) => diffs.find((d) => d.employeeId === employee().employeeId) ?? null

  return (
    <div>
      <fieldset>
        <legend>Who</legend>
        <div className="grid2">
          <label className="field"><span>Full name</span><input value={basics.name} onChange={setBasic('name')} /></label>
          <label className="field"><span>Work email</span><input type="email" value={basics.email} onChange={setBasic('email')} /></label>
          <label className="field"><span>Job title</span><input value={basics.title} onChange={setBasic('title')} /></label>
          <label className="field"><span>Start date</span><input type="date" value={basics.joinDate} onChange={setBasic('joinDate')} /></label>
        </div>
      </fieldset>
      <EmployeeFields values={values} onChange={(v) => { setValues(v); setDiff(null) }} attributes={attributes} people={people} hideStatus />
      <ErrorNotice error={error} />
      {saved && (
        <div className="notice ok">
          <strong>Saved.</strong> {saved.writes.opened.length > 0
            ? `${saved.writes.opened.length} policies assigned.`
            : `Their policies will be assigned on ${formatDate(basics.joinDate)}.`}{' '}
          <Link href={`/employees/${saved.change.objectId}?date=${basics.joinDate}`}>View {basics.name}</Link>
        </div>
      )}
      <div className="row" style={{ marginBottom: '1rem' }}>
        <button className="btn" disabled={!complete || busy} onClick={() => run(() => api.preview({ type: 'employee_added', employee: employee() }), (d) => setDiff(mine(d)))}>
          Preview policies
        </button>
        <button className="btn primary" disabled={!complete || busy || saved !== null} onClick={() =>
          run(() => api.addEmployee(employee()), (r) => { setSaved(r); setDiff(mine(r.diffs)) })}>
          Save
        </button>
        {!complete && <span className="small faint">Name, email, title, department and start date are needed.</span>}
      </div>
      {diff && (
        <div className="card">
          <h2>These policies will be assigned on their start date ({formatDate(diff.effectiveFrom)})</h2>
          <table>
            <thead><tr><th>Category</th><th>Policy</th><th>How</th><th>Why</th></tr></thead>
            <tbody>
              {diff.gained.map((p) => (
                <tr key={p.policyId}>
                  <td className="muted">{p.categoryLabel}</td><td><strong>{p.policyName}</strong></td>
                  <td><ViaBadge via={p.via} /></td><td className="small muted">{p.explanation.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

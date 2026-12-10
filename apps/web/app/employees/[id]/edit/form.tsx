'use client'
import type { AssignmentDiff, Employee, EmployeeChanges } from '@hr/core'
import Link from 'next/link'
import { useState } from 'react'
import { DiffView } from '../../../../components/DiffView'
import { EmployeeFields, FIELD_KEYS, toRecord, valuesOf, type FieldValues } from '../../../../components/EmployeeFields'
import { ErrorNotice } from '../../../../components/ErrorNotice'
import { WriteSummary } from '../../../../components/WriteSummary'
import { api } from '../../../../lib/api'
import type { AttributeMeta, Person, WriteResult } from '../../../../lib/types'

interface Props { record: Employee; today: string; attributes: AttributeMeta[]; people: Person[]; policyNames: Record<string, string> }

export function EditForm({ record, today, attributes, people, policyNames }: Props) {
  const [values, setValues] = useState<FieldValues>(valuesOf(record))
  const [effectiveFrom, setEffectiveFrom] = useState(today)
  const [note, setNote] = useState('')
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [saved, setSaved] = useState<WriteResult | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const changes = (): EmployeeChanges => {
    const next = toRecord(values)
    const out: EmployeeChanges = {}
    for (const k of FIELD_KEYS) if (next[k] !== record[k]) Object.assign(out, { [k]: next[k] })
    if (note.trim()) out.changeNote = note.trim()
    return out
  }
  const changed = Object.keys(changes()).filter((k) => k !== 'changeNote').length > 0
  const names = { ...policyNames, ...Object.fromEntries(people.map((p) => [p.employeeId, p.name])) }

  async function run<T>(fn: () => Promise<T>, done: (v: T) => void) {
    setBusy(true); setError(null)
    try { done(await fn()) } catch (e) { setError(e) } finally { setBusy(false) }
  }
  const edit = (v: FieldValues) => { setValues(v); setDiffs(null); setSaved(null) }

  return (
    <div>
      <EmployeeFields values={values} onChange={edit} attributes={attributes} people={people} selfId={record.employeeId} />
      <fieldset>
        <legend>When</legend>
        <div className="grid2">
          <label className="field"><span>Effective from</span>
            <input type="date" value={effectiveFrom} onChange={(e) => { setEffectiveFrom(e.target.value); setDiffs(null) }} />
          </label>
          <label className="field"><span>Note (optional)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Relocated to Los Angeles" />
          </label>
        </div>
      </fieldset>
      <ErrorNotice error={error} />
      {saved && <WriteSummary result={saved} names={names} />}
      <div className="row" style={{ marginBottom: '1rem' }}>
        <button className="btn" disabled={!changed || busy} onClick={() =>
          run(() => api.preview({ type: 'employee_updated', employeeId: record.employeeId, changes: changes(), effectiveFrom }), setDiffs)}>
          Preview changes
        </button>
        <button className="btn primary" disabled={!changed || busy || saved !== null} onClick={() =>
          run(() => api.updateEmployee(record.employeeId, changes(), effectiveFrom), (r) => { setSaved(r); setDiffs(r.diffs) })}>
          Save
        </button>
        {saved && <Link href={`/employees/${record.employeeId}`}>View {record.name}</Link>}
        {!changed && <span className="small faint">Change a field to preview its effect.</span>}
      </div>
      {diffs && (
        <div className="card">
          <h2>{saved ? 'What changed' : 'What will change'}</h2>
          <DiffView diffs={diffs} focusId={record.employeeId} names={names} />
        </div>
      )}
    </div>
  )
}

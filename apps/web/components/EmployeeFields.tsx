'use client'
import type { Employee } from '@hr/core'
import { label } from '../lib/format'
import type { AttributeMeta, Person } from '../lib/types'

/** The rule-relevant fields of an employee record. Values are edited as strings; '' means empty. */
export type FieldValues = Record<FieldKey, string>
export type FieldKey =
  | 'level' | 'department' | 'employmentType' | 'payType' | 'workCountry' | 'workState' | 'workCity'
  | 'workArrangement' | 'homeCountry' | 'homeState' | 'managerId' | 'status' | 'legalEntity'

export const FIELD_KEYS: FieldKey[] = [
  'level', 'department', 'employmentType', 'payType', 'workCountry', 'workState', 'workCity',
  'workArrangement', 'homeCountry', 'homeState', 'managerId', 'status', 'legalEntity',
]
const NULLABLE: FieldKey[] = ['workState', 'workCity', 'homeState', 'managerId']

export const valuesOf = (e: Employee): FieldValues =>
  Object.fromEntries(FIELD_KEYS.map((k) => [k, e[k] ?? ''])) as FieldValues

/** Turn edited strings back into record values (empty nullable fields become null). */
export function toRecord(v: FieldValues): Pick<Employee, FieldKey> {
  const out: Record<string, string | null> = {}
  for (const k of FIELD_KEYS) out[k] = NULLABLE.includes(k) && v[k].trim() === '' ? null : v[k].trim()
  return out as Pick<Employee, FieldKey>
}

interface Props {
  values: FieldValues
  onChange: (next: FieldValues) => void
  attributes: AttributeMeta[]
  people: Person[]
  selfId?: string
  hideStatus?: boolean
}

export function EmployeeFields({ values, onChange, attributes, people, selfId, hideStatus }: Props) {
  const set = (k: FieldKey) => (e: { target: { value: string } }) => onChange({ ...values, [k]: e.target.value })
  const options = (k: string) => attributes.find((a) => a.key === k)?.options ?? []
  const choice = (k: FieldKey, title: string) => (
    <label className="field"><span>{title}</span>
      <select value={values[k]} onChange={set(k)}>
        {options(k).map((o) => <option key={o} value={o}>{label(o)}</option>)}
      </select>
    </label>
  )
  const text = (k: FieldKey, title: string, placeholder = '') => (
    <label className="field"><span>{title}</span><input value={values[k]} onChange={set(k)} placeholder={placeholder} /></label>
  )
  return (
    <>
      <fieldset>
        <legend>Role</legend>
        <div className="grid2">
          {choice('level', 'Level')}
          {text('department', 'Department')}
          {choice('employmentType', 'Employment type')}
          {choice('payType', 'Pay type')}
          {text('legalEntity', 'Legal entity')}
          <label className="field"><span>Manager</span>
            <select value={values.managerId} onChange={set('managerId')}>
              <option value="">No manager</option>
              {people.filter((p) => p.employeeId !== selfId && (p.employed || p.employeeId === values.managerId))
                .map((p) => <option key={p.employeeId} value={p.employeeId}>{p.name}</option>)}
            </select>
          </label>
          {!hideStatus && choice('status', 'Status')}
        </div>
      </fieldset>
      <fieldset>
        <legend>Where they work and live</legend>
        <div className="grid2">
          {text('workCountry', 'Work country', 'US')}
          {text('workState', 'Work state', 'CA')}
          {text('workCity', 'Work city')}
          {choice('workArrangement', 'Work arrangement')}
          {text('homeCountry', 'Home country', 'US')}
          {text('homeState', 'Home state', 'CA')}
        </div>
      </fieldset>
    </>
  )
}

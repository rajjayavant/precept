'use client'
import type { Employee } from '@hr/core'
import { EmployeeCombobox } from '@/components/form/EmployeeCombobox'
import { describedBy, Field, FormSection } from '@/components/form/Field'
import { SelectField } from '@/components/form/SelectField'
import { Input } from '@/components/ui/input'
import { label } from '@/lib/format'
import type { AttributeMeta, Person } from '@/lib/types'

export type FieldKey =
  | 'level' | 'department' | 'employmentType' | 'payType' | 'workCountry' | 'workState' | 'workCity'
  | 'workArrangement' | 'homeCountry' | 'homeState' | 'managerId' | 'status' | 'legalEntity'
export type FieldValues = Record<FieldKey, string>
export type FieldErrors = Partial<Record<string, string>>

export const FIELD_KEYS: FieldKey[] = [
  'level', 'department', 'employmentType', 'payType', 'workCountry', 'workState', 'workCity',
  'workArrangement', 'homeCountry', 'homeState', 'managerId', 'status', 'legalEntity',
]
const NULLABLE: FieldKey[] = ['workState', 'workCity', 'homeState', 'managerId']
export const FIELD_LABEL: Record<FieldKey, string> = {
  level: 'Level', department: 'Department', employmentType: 'Employment type', payType: 'Pay type', workCountry: 'Work country',
  workState: 'Work state', workCity: 'Work city', workArrangement: 'Work arrangement', homeCountry: 'Home country',
  homeState: 'Home state', managerId: 'Manager', status: 'Status', legalEntity: 'Legal entity',
}

export const valuesOf = (e: Employee): FieldValues => Object.fromEntries(FIELD_KEYS.map((k) => [k, e[k] ?? ''])) as FieldValues

export function toRecord(v: FieldValues): Pick<Employee, FieldKey> {
  const out: Record<string, string | null> = {}
  for (const k of FIELD_KEYS) out[k] = NULLABLE.includes(k) && v[k].trim() === '' ? null : v[k].trim()
  return out as Pick<Employee, FieldKey>
}

interface Props {
  values: FieldValues; onChange: (next: FieldValues) => void; attributes: AttributeMeta[]; people: Person[]
  errors?: FieldErrors; selfId?: string; hideStatus?: boolean
}

export function EmployeeFields({ values, onChange, attributes, people, errors = {}, selfId, hideStatus }: Props) {
  const set = (k: FieldKey, v: string) => onChange({ ...values, [k]: v })
  const id = (k: FieldKey) => `field-${k}`
  const choice = (k: FieldKey) => (
    <Field id={id(k)} label={FIELD_LABEL[k]} error={errors[k]}>
      <SelectField id={id(k)} value={values[k]} onChange={(v) => set(k, v)} describedBy={describedBy(id(k), errors[k])} invalid={!!errors[k]}
        options={(attributes.find((a) => a.key === k)?.options ?? []).map((o) => ({ value: o, label: label(o) }))} />
    </Field>
  )
  const text = (k: FieldKey, hint?: string) => (
    <Field id={id(k)} label={FIELD_LABEL[k]} hint={hint} error={errors[k]}>
      <Input id={id(k)} value={values[k]} onChange={(e) => set(k, e.target.value)} aria-describedby={describedBy(id(k), errors[k], hint)} aria-invalid={!!errors[k] || undefined} />
    </Field>
  )
  const managers = people.filter((p) => p.employeeId !== selfId && (p.employed || p.employeeId === values.managerId))
  return (
    <>
      <FormSection title="Role" description="Level, department and how they are employed.">
        {choice('level')}
        {text('department')}
        {choice('employmentType')}
        {choice('payType')}
        {text('legalEntity')}
        <Field id={id('managerId')} label="Manager" error={errors.managerId}>
          <EmployeeCombobox id={id('managerId')} people={managers} value={values.managerId ? [values.managerId] : []} noneLabel="No manager" allowNone labelledBy={`${id('managerId')}-label`}
            onChange={(ids) => set('managerId', ids[0] ?? '')} describedBy={describedBy(id('managerId'), errors.managerId)} />
        </Field>
        {!hideStatus && choice('status')}
      </FormSection>
      <FormSection title="Location" description="Where they work and where they live. Two-letter codes, like US and CA.">
        {text('workCountry', 'Country code, e.g. US')}
        {text('workState', 'Leave empty if none')}
        {text('workCity')}
        {choice('workArrangement')}
        {text('homeCountry', 'Country code, e.g. US')}
        {text('homeState', 'Leave empty if none')}
      </FormSection>
    </>
  )
}

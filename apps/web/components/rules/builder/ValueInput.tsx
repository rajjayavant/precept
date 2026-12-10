'use client'
import { DateInput } from '@/components/form/DateInput'
import { EmployeeCombobox } from '@/components/form/EmployeeCombobox'
import { SelectField } from '@/components/form/SelectField'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { AttributeMeta, OperatorMeta, Person } from '@/lib/types'

interface Props { id: string; attr?: AttributeMeta; op?: OperatorMeta; value: string; onChange: (v: string) => void; people: Person[]; label: string }

/** The value control adapts to the attribute: choices, yes/no, people, numbers, dates, text. */
export function ValueInput({ id, attr, op, value, onChange, people, label }: Props) {
  if (!op || op.value === 'none') return <span className="text-caption text-fg-muted">No value needed</span>
  const list = op.value === 'list'
  const values = value.split(',').map((s) => s.trim()).filter(Boolean)
  if (attr?.type === 'yes_no') {
    return <SelectField id={id} value={value} onChange={onChange} placeholder="Yes or no" options={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} />
  }
  if (attr?.type === 'employee') {
    return <EmployeeCombobox id={id} labelledBy={`${id}-label`} people={people} value={values} multiple={list} noneLabel="Choose a person" onChange={(ids) => onChange(ids.join(','))} />
  }
  if (attr?.options && list) {
    return (
      <ToggleGroup id={id} type="multiple" variant="outline" size="sm" value={values} onValueChange={(v) => onChange(v.join(','))} aria-label={label} className="flex flex-wrap justify-start gap-1">
        {attr.options.map((o) => <ToggleGroupItem key={o} value={o} className="h-8 min-w-8 rounded-md! border px-2 font-mono text-[12px] data-[state=on]:border-blue data-[state=on]:bg-blue/12 data-[state=on]:text-fg">{o}</ToggleGroupItem>)}
      </ToggleGroup>
    )
  }
  if (attr?.options) {
    return <SelectField id={id} value={value} onChange={onChange} placeholder="Choose…" options={attr.options.map((o) => ({ value: o, label: o }))} />
  }
  if (attr?.type === 'date' && !list) return <DateInput id={id} value={value} onChange={onChange} optional />
  return (
    <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} inputMode={attr?.type === 'number' ? 'decimal' : undefined}
      placeholder={list ? 'Separate values with commas, e.g. CA, NY' : attr?.type === 'number' ? 'A number' : 'Value'} />
  )
}

'use client'
import { X } from 'lucide-react'
import { EmployeeCombobox } from '@/components/form/EmployeeCombobox'
import { SelectField } from '@/components/form/SelectField'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { OPERATOR_WORDS, rowSentence, type Meta, type Row } from './model'
import { ValueInput } from './ValueInput'

interface Props { row: Row; index: number; meta: Meta; onChange: (row: Row) => void; onRemove: () => void }

/** One condition: attribute → operator → value (or a group, or specific people), with a named remove button. */
export function ConditionRow({ row, index, meta, onChange, onRemove }: Props) {
  const n = index + 1
  const id = (part: string) => `cond-${n}-${part}`
  const lbl = (part: string, text: string) => <Label id={`${id(part)}-label`} htmlFor={id(part)} className="text-micro text-fg-muted">{text}</Label>
  const remove = (
    <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Remove condition: ${rowSentence(row, meta)}`} className="self-end">
      <X aria-hidden />
    </Button>
  )
  let body
  if (row.kind === 'group') {
    body = <div className="flex min-w-0 flex-1 flex-col gap-1">{lbl('group', `Condition ${n}: member of group`)}
      <SelectField id={id('group')} value={row.groupId} onChange={(groupId) => onChange({ ...row, groupId })} placeholder="Choose a group"
        options={meta.groups.map((g) => ({ value: g.groupId, label: g.name }))} /></div>
  } else if (row.kind === 'people') {
    body = <div className="flex min-w-0 flex-1 flex-col gap-1">{lbl('people', `Condition ${n}: specific people`)}
      <EmployeeCombobox id={id('people')} labelledBy={`${id('people')}-label`} people={meta.people} value={row.employeeIds} multiple noneLabel="Choose people" onChange={(employeeIds) => onChange({ ...row, employeeIds })} /></div>
  } else {
    const attr = meta.attributes.find((a) => a.key === row.attribute)
    const op = meta.operators.find((o) => o.key === row.operator)
    const allowed = meta.operators.filter((o) => attr && o.types.includes(attr.type))
    const chooseAttribute = (key: string) => {
      const next = meta.attributes.find((a) => a.key === key)
      const keep = next && op?.types.includes(next.type)
      onChange({ ...row, attribute: key, operator: keep ? row.operator : 'eq', value: '' })
    }
    body = (
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.3fr)]">
        <div className="flex min-w-0 flex-col gap-1">{lbl('attr', `Condition ${n}: attribute`)}
          <SelectField id={id('attr')} value={row.attribute} onChange={chooseAttribute} options={meta.attributes.map((a) => ({ value: a.key, label: a.label }))} /></div>
        <div className="flex min-w-0 flex-col gap-1">{lbl('op', 'Comparison')}
          <SelectField id={id('op')} value={row.operator} onChange={(operator) => onChange({ ...row, operator, value: '' })}
            options={allowed.map((o) => ({ value: o.key, label: OPERATOR_WORDS[o.key] ?? o.key }))} /></div>
        <div className="flex min-w-0 flex-col gap-1">{lbl('value', 'Value')}
          <ValueInput id={id('value')} attr={attr} op={op} value={row.value} onChange={(value) => onChange({ ...row, value })} people={meta.people} label={`Condition ${n} values`} /></div>
      </div>
    )
  }
  return <li className="flex items-start gap-2 rounded-lg border bg-surface-2 p-3">{body}{remove}</li>
}

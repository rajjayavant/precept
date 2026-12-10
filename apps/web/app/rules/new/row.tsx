'use client'
import type { AttributeMeta, GroupView, OperatorMeta, Person } from '../../../lib/types'
import { OPERATOR_WORDS, type Row } from './condition'

interface Props {
  row: Row; attributes: AttributeMeta[]; operators: OperatorMeta[]; groups: GroupView[]; people: Person[]
  onChange: (row: Row) => void; onRemove: () => void
}

/** One condition row: attribute → operator → value, a group, or a list of people. */
export function RowEditor({ row, attributes, operators, groups, people, onChange, onRemove }: Props) {
  const remove = <button className="btn" onClick={onRemove} aria-label="Remove condition">✕</button>
  if (row.kind === 'group') {
    return (
      <div className="cond-row">
        <span className="small muted">Is a member of group</span>
        <select value={row.groupId} onChange={(e) => onChange({ ...row, groupId: e.target.value })} style={{ gridColumn: 'span 2' }}>
          {groups.map((g) => <option key={g.groupId} value={g.groupId}>{g.name}</option>)}
        </select>
        {remove}
      </div>
    )
  }
  if (row.kind === 'people') {
    return (
      <div className="cond-row">
        <span className="small muted">Is one of these people</span>
        <select multiple size={4} value={row.employeeIds} style={{ gridColumn: 'span 2' }}
          onChange={(e) => onChange({ ...row, employeeIds: [...e.target.selectedOptions].map((o) => o.value) })}>
          {people.map((p) => <option key={p.employeeId} value={p.employeeId}>{p.name}</option>)}
        </select>
        {remove}
      </div>
    )
  }
  const attr = attributes.find((a) => a.key === row.attribute)
  const allowed = operators.filter((o) => attr && o.types.includes(attr.type))
  const op = operators.find((o) => o.key === row.operator)
  const chooseAttribute = (key: string) => {
    const next = attributes.find((a) => a.key === key)
    const keep = next && op && op.types.includes(next.type)
    onChange({ ...row, attribute: key, operator: keep ? row.operator : 'eq', value: '' })
  }
  return (
    <div className="cond-row">
      <select value={row.attribute} onChange={(e) => chooseAttribute(e.target.value)}>
        {attributes.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
      </select>
      <select value={row.operator} onChange={(e) => onChange({ ...row, operator: e.target.value })}>
        {allowed.map((o) => <option key={o.key} value={o.key}>{OPERATOR_WORDS[o.key] ?? o.key}</option>)}
      </select>
      {op?.value === 'none' ? <span /> : attr?.type === 'yes_no' ? (
        <select value={row.value} onChange={(e) => onChange({ ...row, value: e.target.value })}>
          <option value="">Choose…</option><option value="true">Yes</option><option value="false">No</option>
        </select>
      ) : attr?.options && op?.value === 'single' ? (
        <select value={row.value} onChange={(e) => onChange({ ...row, value: e.target.value })}>
          <option value="">Choose…</option>
          {attr.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input value={row.value} onChange={(e) => onChange({ ...row, value: e.target.value })}
          type={attr?.type === 'date' && op?.value === 'single' ? 'date' : attr?.type === 'number' ? 'number' : 'text'}
          placeholder={op?.value === 'list' ? (attr?.options ? attr.options.slice(0, 2).join(', ') : 'CA, NY') : ''} />
      )}
      {remove}
    </div>
  )
}

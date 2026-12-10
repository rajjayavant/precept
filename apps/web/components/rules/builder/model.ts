// Builder rows <-> a core Condition, plus the readable sentence. Rows are flat: ALL or ANY of them.
import type { Condition, Operator } from '@hr/core'
import type { AttributeMeta, GroupView, OperatorMeta, Person } from '@/lib/types'

export type Row =
  | { kind: 'attribute'; attribute: string; operator: string; value: string }
  | { kind: 'group'; groupId: string }
  | { kind: 'people'; employeeIds: string[] }

export const OPERATOR_WORDS: Record<string, string> = {
  eq: 'is', neq: 'is not', in: 'is one of', notIn: 'is not one of', gt: 'is more than', gte: 'is at least',
  lt: 'is less than', lte: 'is at most', isEmpty: 'is empty', isNotEmpty: 'is not empty',
}
export const newAttributeRow = (): Row => ({ kind: 'attribute', attribute: 'department', operator: 'eq', value: '' })

export interface Meta { attributes: AttributeMeta[]; operators: OperatorMeta[]; groups: GroupView[]; people: Person[] }

const parts = (raw: string) => raw.split(',').map((s) => s.trim()).filter(Boolean)

function parseValue(raw: string, attr: AttributeMeta | undefined, op: OperatorMeta | undefined): unknown {
  if (!op || op.value === 'none') return undefined
  const one = (t: string): unknown => (attr?.type === 'number' ? Number(t) : attr?.type === 'yes_no' ? t === 'true' : t)
  return op.value === 'list' ? parts(raw).map(one) : one(raw.trim())
}

export function toCondition(mode: 'all' | 'any', rows: Row[], meta: Meta): Condition {
  const out: Condition[] = rows.map((r) => {
    if (r.kind === 'group') return { inGroup: r.groupId }
    if (r.kind === 'people') return { employeeIn: r.employeeIds }
    const attr = meta.attributes.find((a) => a.key === r.attribute)
    const op = meta.operators.find((o) => o.key === r.operator)
    const operator = r.operator as Operator // options come from /meta/operators
    const value = parseValue(r.value, attr, op)
    return value === undefined ? { attribute: r.attribute, operator } : { attribute: r.attribute, operator, value }
  })
  return mode === 'all' ? { all: out } : { any: out }
}

/** "Work state is CA" for one row; used for the live sentence and remove-button names. */
export function rowSentence(r: Row, meta: Meta): string {
  const name = (id: string) => meta.people.find((p) => p.employeeId === id)?.name ?? id
  if (r.kind === 'group') return `In group "${meta.groups.find((g) => g.groupId === r.groupId)?.name ?? 'choose a group'}"`
  if (r.kind === 'people') return `Employee is one of: ${r.employeeIds.map(name).join(', ') || 'choose people'}`
  const attr = meta.attributes.find((a) => a.key === r.attribute)
  const op = meta.operators.find((o) => o.key === r.operator)
  const label = attr?.label ?? r.attribute
  if (op?.value === 'none') return `${label} ${OPERATOR_WORDS[r.operator] ?? r.operator}`
  const shown = attr?.type === 'employee' ? parts(r.value).map(name).join(', ') : attr?.type === 'yes_no' ? (r.value === 'true' ? 'yes' : r.value === 'false' ? 'no' : '') : parts(r.value).join(', ')
  return `${label} ${OPERATOR_WORDS[r.operator] ?? r.operator} ${shown || '…'}`
}

const leafRow = (c: Condition): Row | null => {
  if ('inGroup' in c) return { kind: 'group', groupId: c.inGroup }
  if ('employeeIn' in c) return { kind: 'people', employeeIds: c.employeeIn }
  if ('attribute' in c) {
    const v = c.value
    const text = v === undefined || v === null ? '' : Array.isArray(v) ? v.map(String).join(',') : String(v)
    return { kind: 'attribute', attribute: c.attribute, operator: c.operator, value: text }
  }
  return null
}

/** A stored condition as builder rows, or null when it is nested (shown read-only as text). */
export function fromCondition(c: Condition): { mode: 'all' | 'any'; rows: Row[] } | null {
  const list = 'all' in c ? { mode: 'all' as const, items: c.all } : 'any' in c ? { mode: 'any' as const, items: c.any } : null
  if (!list) { const row = leafRow(c); return row ? { mode: 'all', rows: [row] } : null }
  const rows = list.items.map(leafRow)
  return rows.every((r): r is Row => r !== null) ? { mode: list.mode, rows } : null
}

export function conditionSentence(mode: 'all' | 'any', rows: Row[], meta: Meta): string {
  if (rows.length === 0) return mode === 'all' ? 'Everyone' : 'No one'
  return rows.map((r) => rowSentence(r, meta)).join(mode === 'all' ? ' and ' : ' or ')
}

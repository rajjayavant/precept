// Builder rows <-> a core Condition. Rows are flat: ALL or ANY of them.
import type { Condition, Operator } from '@hr/core'
import type { AttributeMeta, OperatorMeta } from '../../../lib/types'

export type Row =
  | { kind: 'attribute'; attribute: string; operator: string; value: string }
  | { kind: 'group'; groupId: string }
  | { kind: 'people'; employeeIds: string[] }

function parseValue(raw: string, attr: AttributeMeta | undefined, op: OperatorMeta | undefined): unknown {
  if (!op || op.value === 'none') return undefined
  const one = (s: string): unknown => {
    const t = s.trim()
    if (attr?.type === 'number') return Number(t)
    if (attr?.type === 'yes_no') return t === 'true'
    return t
  }
  return op.value === 'list' ? raw.split(',').map(one).filter((v) => v !== '') : one(raw)
}

export function toCondition(mode: 'all' | 'any', rows: Row[], attributes: AttributeMeta[], operators: OperatorMeta[]): Condition {
  const parts: Condition[] = rows.map((r) => {
    if (r.kind === 'group') return { inGroup: r.groupId }
    if (r.kind === 'people') return { employeeIn: r.employeeIds }
    const attr = attributes.find((a) => a.key === r.attribute)
    const op = operators.find((o) => o.key === r.operator)
    const value = parseValue(r.value, attr, op)
    const operator = r.operator as Operator // options come from /meta/operators
    return value === undefined ? { attribute: r.attribute, operator } : { attribute: r.attribute, operator, value }
  })
  return mode === 'all' ? { all: parts } : { any: parts }
}

export const OPERATOR_WORDS: Record<string, string> = {
  eq: 'is', neq: 'is not', in: 'is one of', notIn: 'is not one of', gt: 'is more than', gte: 'is at least',
  lt: 'is less than', lte: 'is at most', isEmpty: 'is empty', isNotEmpty: 'is not empty',
}

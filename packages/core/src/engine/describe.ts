// describeCondition: a condition as one readable sentence, for the rules screen.
// "Work state is CA and (Level is EXEC or Tenure (years) is at least 2)"
import type { Condition } from '../types/condition'
import type { Dataset, Id } from '../types/domain'
import { attributeDefinition } from '../config/attributes'
import { formatValue, operatorDefinition } from '../config/operators'
import { byKey, sortedBy } from '../lib/sort'
import { isAll, isAny, isAttribute, isEmployeeIn, isInGroup, isNot } from './conditions'

export function describeCondition(condition: Condition, data: Dataset): string {
  return describe(condition, data, false)
}

/** `nested` wraps multi-part ANDs/ORs in parentheses so precedence stays clear. */
function describe(c: Condition, data: Dataset, nested: boolean): string {
  if (isAll(c) || isAny(c)) {
    const parts = isAll(c) ? c.all : c.any
    if (parts.length === 0) return isAll(c) ? 'Everyone' : 'No one'
    if (parts.length === 1 && parts[0]) return describe(parts[0], data, nested)
    const text = parts.map((p) => describe(p, data, true)).join(isAll(c) ? ' and ' : ' or ')
    return nested ? `(${text})` : text
  }
  if (isNot(c)) return `not (${describe(c.not, data, false)})`
  if (isInGroup(c)) return `In group "${groupName(data, c.inGroup)}"`
  if (isEmployeeIn(c)) return `Employee is one of: ${c.employeeIn.map((id) => personName(data, id)).join(', ')}`
  if (isAttribute(c)) {
    const def = attributeDefinition(c.attribute)
    const op = operatorDefinition(c.operator)
    if (!def || !op) return `${c.attribute} ${c.operator} ${formatValue(c.value)}`
    const show = (v: unknown): unknown =>
      def.type !== 'employee' ? v : Array.isArray(v) ? v.map(show) : typeof v === 'string' ? personName(data, v) : v
    return op.describe(def.label, show(c.value), def.type)
  }
  return 'Unrecognised condition'
}

/** Latest name on record, so text stays stable whatever date is being viewed. */
function groupName(data: Dataset, groupId: Id): string {
  return sortedBy(data.groups.filter((g) => g.groupId === groupId), byKey((g) => g.validFrom)).at(-1)?.name ?? groupId
}

function personName(data: Dataset, employeeId: Id): string {
  return sortedBy(data.employees.filter((e) => e.employeeId === employeeId), byKey((e) => e.validFrom)).at(-1)?.name ?? employeeId
}

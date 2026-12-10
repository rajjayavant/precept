// Shared condition checks for rules and groups: attributes, operators, value shapes, references.
import type { Condition } from '../types/condition'
import type { Dataset, Id } from '../types/domain'
import type { ValidationError } from '../types/engine'
import { attributeDefinition, type AttributeDefinition } from '../config/attributes'
import { operatorAllowed, operatorDefinition, type OperatorDefinition } from '../config/operators'
import { isISODate } from '../lib/dates'
import { isAll, isAny, isAttribute, isEmployeeIn, isInGroup, isNot } from '../engine/conditions'
import { employeeExists, groupExists } from '../engine/records'

const err = (field: string, message: string): ValidationError => ({ field, message })

/** `knownGroups` lets a group being created reference itself (caught later as a cycle). */
export function validateCondition(data: Dataset, condition: unknown, path: string, knownGroups: readonly Id[] = []): ValidationError[] {
  if (typeof condition !== 'object' || condition === null) return [err(path, 'Condition must be an object')]
  const c = condition as Condition // shape is checked branch by branch below
  if (isAll(c) || isAny(c)) {
    const [key, list] = isAll(c) ? ['all', c.all] : ['any', c.any]
    if (!Array.isArray(list)) return [err(`${path}.${key}`, `"${key}" must be a list of conditions`)]
    return list.flatMap((child, i) => validateCondition(data, child, `${path}.${key}[${i}]`, knownGroups))
  }
  if (isNot(c)) return validateCondition(data, c.not, `${path}.not`, knownGroups)
  if (isInGroup(c)) {
    const ok = typeof c.inGroup === 'string' && (groupExists(data, c.inGroup) || knownGroups.includes(c.inGroup))
    return ok ? [] : [err(`${path}.inGroup`, `Group "${String(c.inGroup)}" does not exist`)]
  }
  if (isEmployeeIn(c)) {
    if (!Array.isArray(c.employeeIn) || c.employeeIn.length === 0) return [err(`${path}.employeeIn`, 'Pick at least one employee')]
    return c.employeeIn
      .filter((id) => typeof id !== 'string' || !employeeExists(data, id))
      .map((id) => err(`${path}.employeeIn`, `Employee "${String(id)}" does not exist`))
  }
  if (isAttribute(c)) return validateAttribute(data, c.attribute, c.operator, c.value, path)
  return [err(path, 'Unrecognised condition: expected all, any, not, attribute, inGroup or employeeIn')]
}

function validateAttribute(data: Dataset, attribute: unknown, operator: unknown, value: unknown, path: string): ValidationError[] {
  const def = typeof attribute === 'string' ? attributeDefinition(attribute) : undefined
  if (!def) return [err(`${path}.attribute`, `Unknown attribute "${String(attribute)}"`)]
  const op = typeof operator === 'string' ? operatorDefinition(operator) : undefined
  if (!op) return [err(`${path}.operator`, `Unknown operator "${String(operator)}"`)]
  if (!operatorAllowed(op, def)) {
    return [err(`${path}.operator`, `"${op.key}" cannot be used with ${def.label} (${def.ranked ? 'ranked ' : ''}${def.type})`)]
  }
  return validateValue(data, def, op, value, `${path}.value`)
}

function validateValue(data: Dataset, def: AttributeDefinition, op: OperatorDefinition, value: unknown, path: string): ValidationError[] {
  if (op.value === 'none') return value === undefined || value === null ? [] : [err(path, `"${op.key}" takes no value`)]
  if (op.value === 'list') {
    if (!Array.isArray(value) || value.length === 0) return [err(path, `"${op.key}" needs a non-empty list of values`)]
    return value.flatMap((v, i) => scalarErrors(data, def, op, v, `${path}[${i}]`))
  }
  if (Array.isArray(value)) return [err(path, `"${op.key}" needs a single value, not a list`)]
  return scalarErrors(data, def, op, value, path)
}

function scalarErrors(data: Dataset, def: AttributeDefinition, op: OperatorDefinition, v: unknown, path: string): ValidationError[] {
  switch (def.type) {
    case 'number':
      return typeof v === 'number' && Number.isFinite(v) ? [] : [err(path, `${def.label} needs a number`)]
    case 'date':
      return isISODate(v) ? [] : [err(path, `${def.label} needs a date in YYYY-MM-DD format`)]
    case 'yes_no':
      return typeof v === 'boolean' ? [] : [err(path, `${def.label} needs yes or no (true/false)`)]
    case 'choice': {
      if (typeof v === 'string' && (!def.options || def.options.includes(v))) return []
      const what = op.ordered ? `a valid ${def.label.toLowerCase()}` : 'one of the allowed values'
      return [err(path, `${def.label} needs ${what}: ${(def.options ?? []).join(', ')}`)]
    }
    case 'employee':
      if (typeof v !== 'string') return [err(path, `${def.label} needs an employee id`)]
      return employeeExists(data, v) ? [] : [err(path, `Employee "${v}" does not exist`)]
    case 'text':
      return typeof v === 'string' ? [] : [err(path, `${def.label} needs text`)]
  }
}

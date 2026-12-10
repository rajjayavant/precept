// An employee's record on a date plus every attribute value rules can test.
import type { Dataset, ISODate, Id } from '../types/domain'
import type { EmployeeFacts } from '../types/engine'
import { ATTRIBUTES, CUSTOM_PREFIX, attributeDefinition, attributeValue } from '../config/attributes'
import { compareStrings } from '../lib/sort'
import { employeeRecordOn } from './records'

/** Facts for one employee on one date, or null if they have no record that day. */
export function buildFacts(data: Dataset, employeeId: Id, date: ISODate): EmployeeFacts | null {
  const employee = employeeRecordOn(data, employeeId, date)
  if (!employee) return null
  const ctx = { employee, date, data }
  const values: Record<string, unknown> = {}
  for (const def of ATTRIBUTES) values[def.key] = attributeValue(def, ctx)
  for (const name of Object.keys(employee.custom).sort(compareStrings)) {
    const def = attributeDefinition(CUSTOM_PREFIX + name)
    if (def) values[def.key] = attributeValue(def, ctx)
  }
  return { employee, date, values }
}

import type { FieldValues } from '@/components/employees/EmployeeFields'

/** Client checks that mirror the API, so errors show under the field before a round trip. */
export function validateEmployeeFields(v: FieldValues): Record<string, string> {
  const errs: Record<string, string> = {}
  if (!v.department.trim()) errs.department = 'Enter a department.'
  if (!v.legalEntity.trim()) errs.legalEntity = 'Enter a legal entity.'
  if (!/^[A-Za-z]{2}$/.test(v.workCountry.trim())) errs.workCountry = 'Use a two-letter country code, like US.'
  if (!/^[A-Za-z]{2}$/.test(v.homeCountry.trim())) errs.homeCountry = 'Use a two-letter country code, like US.'
  return errs
}

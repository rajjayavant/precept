// Finding the dated records (employee, group, pick, rule) that apply on a given date.
import type { Dataset, Employee, Group, GroupPick, ISODate, Id, Policy, PolicyCategory } from '../types/domain'
import { isOnDate } from '../lib/dates'
import { byKey, compareStrings, sortedBy, uniqueSorted } from '../lib/sort'

interface Dated { validFrom: ISODate; validTo: ISODate | null }

/** The record valid on `date`. If bad data has overlaps, the latest-starting one wins. */
export function recordOn<T extends Dated>(records: readonly T[], date: ISODate): T | undefined {
  let found: T | undefined
  for (const r of records) {
    if (!isOnDate(r.validFrom, r.validTo, date)) continue
    if (!found || r.validFrom > found.validFrom) found = r
  }
  return found
}

export function employeeRecords(data: Dataset, employeeId: Id): Employee[] {
  return sortedBy(data.employees.filter((e) => e.employeeId === employeeId), byKey((e) => e.validFrom))
}

export function employeeRecordOn(data: Dataset, employeeId: Id, date: ISODate): Employee | undefined {
  return recordOn(data.employees.filter((e) => e.employeeId === employeeId), date)
}

/** The record to name someone by when none is valid on the date: the last one starting on or before it, else the first. */
export function displayRecord(data: Dataset, employeeId: Id, date: ISODate): Employee | undefined {
  const records = employeeRecords(data, employeeId)
  return records.filter((r) => r.validFrom <= date).at(-1) ?? records[0]
}

export function employeeName(data: Dataset, employeeId: Id, date: ISODate): string {
  return displayRecord(data, employeeId, date)?.name ?? employeeId
}

/** Employed on `date`: on or after joinDate, before exitDate, and not terminated. */
export function isEmployedOn(record: Employee | undefined, date: ISODate): boolean {
  if (!record) return false
  if (date < record.joinDate) return false
  if (record.exitDate !== null && date >= record.exitDate) return false
  return record.status !== 'terminated'
}

export function allEmployeeIds(data: Dataset): Id[] {
  return uniqueSorted(data.employees.map((e) => e.employeeId))
}

/** Employees who are employed on `date` and whose record on `date` names `managerId` as manager. */
export function directReportsOn(data: Dataset, managerId: Id, date: ISODate): Id[] {
  const reports = new Set<Id>()
  for (const r of data.employees) {
    if (r.managerId !== managerId || !isOnDate(r.validFrom, r.validTo, date)) continue
    if (isEmployedOn(employeeRecordOn(data, r.employeeId, date), date)) reports.add(r.employeeId)
  }
  return [...reports].sort(compareStrings)
}

export function groupRecordOn(data: Dataset, groupId: Id, date: ISODate): Group | undefined {
  return recordOn(data.groups.filter((g) => g.groupId === groupId), date)
}

export function allGroupIds(data: Dataset): Id[] {
  return uniqueSorted(data.groups.map((g) => g.groupId))
}

export function groupExists(data: Dataset, groupId: Id): boolean {
  return data.groups.some((g) => g.groupId === groupId)
}

export function employeeExists(data: Dataset, employeeId: Id): boolean {
  return data.employees.some((e) => e.employeeId === employeeId)
}

export function picksOn(data: Dataset, groupId: Id, employeeId: Id, date: ISODate): GroupPick[] {
  return data.groupPicks.filter(
    (p) => p.groupId === groupId && p.employeeId === employeeId && isOnDate(p.validFrom, p.validTo, date),
  )
}

export function findPolicy(data: Dataset, policyId: Id): Policy | undefined {
  return data.policies.find((p) => p.policyId === policyId)
}

export function findCategory(data: Dataset, categoryKey: string): PolicyCategory | undefined {
  return data.categories.find((c) => c.categoryKey === categoryKey)
}

/** Categories in display order: sortOrder, then key. */
export function sortedCategories(data: Dataset): PolicyCategory[] {
  return sortedBy(data.categories, byKey((c) => c.sortOrder), byKey((c) => c.categoryKey))
}

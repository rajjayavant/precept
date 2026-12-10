// findTimeTriggers: dates when results change with nobody editing anything
// (rule versions starting/ending, dated records, joins and exits, tenure thresholds).
import type { Condition } from '../types/condition'
import type { Dataset, ISODate, Id } from '../types/domain'
import type { TimeTrigger } from '../types/engine'
import { addDays, addYears, isOnDate } from '../lib/dates'
import { byKey, sortedBy, uniqueSorted } from '../lib/sort'
import { conditionLeaves, isAttribute } from './conditions'
import { groupAffected, matchingEmployees } from './impact'
import { employeeName, employeeRecordOn, employeeRecords, groupRecordOn, isEmployedOn } from './records'
import { tenureCrossings } from './tenure'

export function findTimeTriggers(data: Dataset, from: ISODate, to: ISODate): TimeTrigger[] {
  const found = new Map<string, { date: ISODate; reason: string; ids: Set<Id> }>()
  const add = (date: ISODate | null, reason: string, ids: () => readonly (Id | null | undefined)[]) => {
    if (date === null || date <= from || date > to) return
    const key = `${date}|${reason}`
    const entry = found.get(key) ?? { date, reason, ids: new Set<Id>() }
    for (const id of ids()) if (id) entry.ids.add(id)
    found.set(key, entry)
  }

  for (const r of data.rules) {
    if (r.status !== 'active') continue
    const ref = `"${r.name}" v${r.version}`
    const label = `Rule ${ref}`
    add(r.validFrom, `${label} starts`, () => matchingEmployees(data, r.condition, r.validFrom))
    const end = r.validTo
    if (end !== null) add(end, `${label} ends`, () => matchingEmployees(data, r.condition, addDays(end, -1)))
    tenureTriggers(data, r.condition, `rule ${ref}`, (d) => isOnDate(r.validFrom, r.validTo, d), add)
  }

  for (const id of uniqueSorted(data.employees.map((e) => e.employeeId))) {
    const records = employeeRecords(data, id)
    records.forEach((rec, i) => {
      const prev = records[i - 1]
      const note = rec.changeNote ? ` (${rec.changeNote})` : ''
      add(rec.validFrom, `${rec.name}: record starts${note}`, () => [id, rec.managerId, prev?.managerId])
      const end = rec.validTo
      if (end !== null && !records.some((r) => r.validFrom === end)) add(end, `${rec.name}: record ends`, () => [id, rec.managerId])
    })
    const latest = records.at(-1)
    if (!latest) continue
    add(latest.joinDate, `${latest.name} joins`, () => [id, employeeRecordOn(data, id, latest.joinDate)?.managerId])
    add(latest.exitDate, `${latest.name} leaves`, () => [id, latest.managerId])
  }

  for (const g of data.groups) {
    const around = (d: ISODate) => groupAffected([data], g.groupId, addDays(d, -1), d)
    add(g.validFrom, `Group "${g.name}" record starts`, () => around(g.validFrom))
    const end = g.validTo
    if (end !== null) add(end, `Group "${g.name}" record ends`, () => around(end))
    if (g.condition) tenureTriggers(data, g.condition, `group "${g.name}"`, (d) => isOnDate(g.validFrom, g.validTo, d), add)
  }

  for (const p of data.groupPicks) {
    const who = employeeName(data, p.employeeId, p.validFrom)
    const verb = p.mode === 'include' ? 'added to' : 'excluded from'
    const group = `group "${groupRecordOn(data, p.groupId, p.validFrom)?.name ?? p.groupId}"`
    add(p.validFrom, `${who} ${verb} ${group}`, () => [p.employeeId])
    if (p.validTo !== null) add(p.validTo, `${who} no longer ${verb} ${group}`, () => [p.employeeId])
  }

  return sortedBy(
    [...found.values()].map(({ date, reason, ids }) => ({ date, reason, employeeIds: uniqueSorted(ids) })),
    byKey((t) => t.date), byKey((t) => t.reason),
  ).filter((t) => t.employeeIds.length > 0)
}

type Add = (date: ISODate | null, reason: string, ids: () => readonly (Id | null | undefined)[]) => void

/** Tenure thresholds in a condition, turned into per-employee crossing dates. */
function tenureTriggers(data: Dataset, condition: Condition, source: string, inEffect: (d: ISODate) => boolean, add: Add) {
  for (const leaf of conditionLeaves(condition)) {
    if (!isAttribute(leaf) || (leaf.attribute !== 'tenureYears' && leaf.attribute !== 'tenureDays')) continue
    if (typeof leaf.value !== 'number') continue
    const unit = leaf.attribute === 'tenureYears' ? 'year' : 'day'
    for (const n of tenureCrossings(leaf.operator, leaf.value)) {
      for (const id of uniqueSorted(data.employees.map((e) => e.employeeId))) {
        for (const rec of employeeRecords(data, id)) {
          const date = unit === 'year' ? addYears(rec.joinDate, n) : addDays(rec.joinDate, n)
          const onDate = employeeRecordOn(data, id, date)
          // Count it once, from the record that is current on the crossing date.
          if (onDate !== rec || !isEmployedOn(rec, date) || !inEffect(date)) continue
          add(date, `Tenure reaches ${n} ${unit}${n === 1 ? '' : 's'} (${source})`, () => [id])
        }
      }
    }
  }
}

// Calendar-date helpers. Dates are 'YYYY-MM-DD' strings; string order is date order.
// Ranges are half-open [validFrom, validTo): validTo is the first day NOT included.
import type { ISODate } from '../types/domain'

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
}

function daysInMonth(y: number, m: number): number {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ?? 0
}

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string') return false
  const m = ISO_DATE.exec(value)
  if (!m) return false
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3])
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo)
}

function parts(date: ISODate): [number, number, number] {
  if (!isISODate(date)) throw new Error(`Invalid date "${date}", expected YYYY-MM-DD`)
  return [Number(date.slice(0, 4)), Number(date.slice(5, 7)), Number(date.slice(8, 10))]
}

const pad = (n: number, width: number) => String(n).padStart(width, '0')
const format = (y: number, m: number, d: number): ISODate => `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`

function toDayNumber(date: ISODate): number {
  const [y, m, d] = parts(date)
  const t = new Date(0)
  t.setUTCFullYear(y, m - 1, d)
  return Math.round(t.getTime() / MS_PER_DAY)
}

function fromDayNumber(n: number): ISODate {
  const t = new Date(n * MS_PER_DAY)
  return format(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
}

export function compareDates(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** True if `date` falls in the half-open range [validFrom, validTo). */
export function isOnDate(validFrom: ISODate, validTo: ISODate | null, date: ISODate): boolean {
  return validFrom <= date && (validTo === null || date < validTo)
}

/** True if two half-open ranges share at least one day. */
export function rangesOverlap(
  aFrom: ISODate, aTo: ISODate | null, bFrom: ISODate, bTo: ISODate | null,
): boolean {
  return (bTo === null || aFrom < bTo) && (aTo === null || bFrom < aTo)
}

export function addDays(date: ISODate, days: number): ISODate {
  return fromDayNumber(toDayNumber(date) + days)
}

/** Same month and day, `years` later. Feb 29 maps to Feb 28 in non-leap years. */
export function addYears(date: ISODate, years: number): ISODate {
  const [y, m, d] = parts(date)
  const year = y + years
  return format(year, m, m === 2 && d === 29 && !isLeapYear(year) ? 28 : d)
}

/** Days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return toDayNumber(to) - toDayNumber(from)
}

/** Whole years completed from `from` to `to`; the anniversary day counts as completed. */
export function completedYears(from: ISODate, to: ISODate): number {
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4))
  return addYears(from, years) <= to ? years : years - 1
}

export function maxDate(a: ISODate, b: ISODate): ISODate {
  return a > b ? a : b
}

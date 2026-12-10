import { describe, expect, test } from 'bun:test'
import { addDays, addYears, compareDates, completedYears, daysBetween, isISODate, isOnDate, rangesOverlap } from '../src/lib/dates'

describe('dates', () => {
  test('ranges are half-open: start included, end excluded', () => {
    expect(isOnDate('2026-01-01', '2026-02-01', '2026-01-01')).toBe(true)
    expect(isOnDate('2026-01-01', '2026-02-01', '2026-01-31')).toBe(true)
    expect(isOnDate('2026-01-01', '2026-02-01', '2026-02-01')).toBe(false)
    expect(isOnDate('2026-01-01', null, '2099-12-31')).toBe(true)
    expect(isOnDate('2026-01-01', null, '2025-12-31')).toBe(false)
  })

  test('overlap respects half-open ends', () => {
    expect(rangesOverlap('2026-01-01', '2026-07-01', '2026-07-01', null)).toBe(false)
    expect(rangesOverlap('2026-01-01', '2026-07-02', '2026-07-01', null)).toBe(true)
    expect(rangesOverlap('2026-01-01', null, '2020-01-01', null)).toBe(true)
  })

  test('addDays crosses months, years and leap days', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  test('addYears maps Feb 29 to Feb 28 in non-leap years', () => {
    expect(addYears('2024-02-29', 1)).toBe('2025-02-28')
    expect(addYears('2024-02-29', 4)).toBe('2028-02-29')
    expect(addYears('2021-12-15', 5)).toBe('2026-12-15')
  })

  test('completedYears counts the anniversary day as completed', () => {
    expect(completedYears('2024-12-20', '2026-12-19')).toBe(1)
    expect(completedYears('2024-12-20', '2026-12-20')).toBe(2)
    expect(completedYears('2024-02-29', '2025-02-27')).toBe(0)
    expect(completedYears('2024-02-29', '2025-02-28')).toBe(1)
  })

  test('daysBetween, compareDates, isISODate', () => {
    expect(daysBetween('2026-01-01', '2026-12-31')).toBe(364)
    expect(daysBetween('2024-01-01', '2025-01-01')).toBe(366)
    expect(compareDates('2026-01-02', '2026-01-10')).toBe(-1)
    expect(isISODate('2026-02-29')).toBe(false)
    expect(isISODate('2024-02-29')).toBe(true)
    expect(isISODate('2026/01/01')).toBe(false)
    expect(isISODate(20260101)).toBe(false)
  })
})

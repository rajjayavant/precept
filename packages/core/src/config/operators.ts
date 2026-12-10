// The comparison operators. Each says which attribute types it supports, how it evaluates,
// and how it reads in plain language. Missing values (null) never satisfy a positive test
// (eq, in, gt, ...); they do satisfy the negative ones (neq, notIn) and isEmpty.
import type { Operator } from '../types/condition'
import { compareDates, isISODate } from '../lib/dates'
import type { AttributeDefinition, AttributeType } from './attributes'

export interface OperatorDefinition {
  key: Operator
  types: readonly AttributeType[]
  /** What `value` must be: nothing, one value, or a non-empty list. */
  value: 'none' | 'single' | 'list'
  /** True for gt/gte/lt/lte: needs an ordered type (number, date, ranked choice). */
  ordered: boolean
  evaluate: (actual: unknown, expected: unknown, def: AttributeDefinition) => boolean
  describe: (label: string, expected: unknown, type?: AttributeType) => string
}

const ALL_TYPES: readonly AttributeType[] = ['text', 'choice', 'number', 'date', 'yes_no', 'employee']
const LIST_TYPES: readonly AttributeType[] = ['text', 'choice', 'number', 'employee']
const ORDERED_TYPES: readonly AttributeType[] = ['number', 'date', 'choice']

export function isEmptyValue(v: unknown): boolean {
  return v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
}

/** Readable form of a value: lists joined, yes/no for booleans, "empty" for missing. */
export function formatValue(v: unknown): string {
  if (isEmptyValue(v)) return 'empty'
  if (Array.isArray(v)) return v.map(formatValue).join(', ')
  if (typeof v === 'boolean') return v ? 'yes' : 'no'
  return String(v)
}

/** Order of two values for an ordered attribute, or null if they cannot be compared. */
export function compareValues(actual: unknown, expected: unknown, def: AttributeDefinition): number | null {
  if (isEmptyValue(actual) || isEmptyValue(expected)) return null
  if (def.type === 'number') {
    return typeof actual === 'number' && typeof expected === 'number' && Number.isFinite(actual) && Number.isFinite(expected)
      ? Math.sign(actual - expected) : null
  }
  if (def.type === 'date') return isISODate(actual) && isISODate(expected) ? compareDates(actual, expected) : null
  if (def.type === 'choice' && def.ranked && def.options) {
    const a = typeof actual === 'string' ? def.options.indexOf(actual) : -1
    const e = typeof expected === 'string' ? def.options.indexOf(expected) : -1
    return a < 0 || e < 0 ? null : Math.sign(a - e)
  }
  return null
}

const ordered = (key: Operator, words: { default: string; date: string }, test: (c: number) => boolean): OperatorDefinition => ({
  key, types: ORDERED_TYPES, value: 'single', ordered: true,
  evaluate: (actual, expected, def) => {
    const c = compareValues(actual, expected, def)
    return c !== null && test(c)
  },
  describe: (label, expected, type) => `${label} ${type === 'date' ? words.date : words.default} ${formatValue(expected)}`,
})

export const OPERATORS: Readonly<Record<Operator, OperatorDefinition>> = {
  eq: {
    key: 'eq', types: ALL_TYPES, value: 'single', ordered: false,
    evaluate: (actual, expected) => !isEmptyValue(actual) && actual === expected,
    describe: (label, expected) => `${label} is ${formatValue(expected)}`,
  },
  neq: {
    key: 'neq', types: ALL_TYPES, value: 'single', ordered: false,
    evaluate: (actual, expected) => isEmptyValue(actual) || actual !== expected,
    describe: (label, expected) => `${label} is not ${formatValue(expected)}`,
  },
  in: {
    key: 'in', types: LIST_TYPES, value: 'list', ordered: false,
    evaluate: (actual, expected) => Array.isArray(expected) && !isEmptyValue(actual) && expected.includes(actual),
    describe: (label, expected) => `${label} is one of ${formatValue(expected)}`,
  },
  notIn: {
    key: 'notIn', types: LIST_TYPES, value: 'list', ordered: false,
    evaluate: (actual, expected) => Array.isArray(expected) && (isEmptyValue(actual) || !expected.includes(actual)),
    describe: (label, expected) => `${label} is not one of ${formatValue(expected)}`,
  },
  gt: ordered('gt', { default: 'is more than', date: 'is after' }, (c) => c > 0),
  gte: ordered('gte', { default: 'is at least', date: 'is on or after' }, (c) => c >= 0),
  lt: ordered('lt', { default: 'is less than', date: 'is before' }, (c) => c < 0),
  lte: ordered('lte', { default: 'is at most', date: 'is on or before' }, (c) => c <= 0),
  isEmpty: {
    key: 'isEmpty', types: ALL_TYPES, value: 'none', ordered: false,
    evaluate: (actual) => isEmptyValue(actual),
    describe: (label) => `${label} is empty`,
  },
  isNotEmpty: {
    key: 'isNotEmpty', types: ALL_TYPES, value: 'none', ordered: false,
    evaluate: (actual) => !isEmptyValue(actual),
    describe: (label) => `${label} is not empty`,
  },
}

/** The operator definition, or undefined for an unknown key coming from stored data. */
export function operatorDefinition(key: string): OperatorDefinition | undefined {
  return Object.prototype.hasOwnProperty.call(OPERATORS, key) ? OPERATORS[key as Operator] : undefined
}

/** Whether `op` can be used with `def`: type listed, and ordered compares need a ranked choice. */
export function operatorAllowed(op: OperatorDefinition, def: AttributeDefinition): boolean {
  if (!op.types.includes(def.type)) return false
  return !(op.ordered && def.type === 'choice' && !def.ranked)
}

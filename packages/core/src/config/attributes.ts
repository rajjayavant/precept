// The attributes rules can test. Adding an attribute means adding one entry to ATTRIBUTES:
// the evaluator, validation and UI read this list and never hard-code attribute names.
import type { Dataset, Employee, ISODate } from '../types/domain'
import { completedYears, daysBetween } from '../lib/dates'
import { directReportsOn } from '../engine/records'

/** Job levels, ranked low to high. `gt`/`gte`/`lt`/`lte` on level compare positions in this list. */
export const LEVELS = ['IC1', 'IC2', 'IC3', 'IC4', 'IC5', 'M1', 'M2', 'M3', 'DIR', 'VP', 'EXEC'] as const

export type AttributeType = 'text' | 'choice' | 'number' | 'date' | 'yes_no' | 'employee'

export interface AttributeContext { employee: Employee; date: ISODate; data: Dataset }

export interface AttributeDefinition {
  key: string
  label: string
  type: AttributeType
  options?: readonly string[]
  ranked?: boolean
  source: 'field' | 'computed'
  /** Computed attributes only. Field attributes read `employee[key]`. */
  compute?: (ctx: AttributeContext) => unknown
}

export const CUSTOM_PREFIX = 'custom.'

const field = (
  key: keyof Employee, label: string, type: AttributeType,
  extra: Pick<AttributeDefinition, 'options' | 'ranked'> = {},
): AttributeDefinition => ({ key, label, type, source: 'field', ...extra })

const tenureFrom = ({ employee, date }: AttributeContext) => (date < employee.joinDate ? null : employee.joinDate)

export const ATTRIBUTES: readonly AttributeDefinition[] = [
  field('employeeId', 'Employee', 'employee'),
  field('joinDate', 'Join date', 'date'),
  field('exitDate', 'Exit date', 'date'),
  field('status', 'Status', 'choice', { options: ['pre_hire', 'active', 'on_leave', 'terminated'] }),
  field('level', 'Level', 'choice', { options: LEVELS, ranked: true }),
  field('department', 'Department', 'text'),
  field('employmentType', 'Employment type', 'choice', { options: ['full_time', 'part_time', 'contractor'] }),
  field('payType', 'Pay type', 'choice', { options: ['hourly', 'salaried'] }),
  field('legalEntity', 'Legal entity', 'text'),
  field('managerId', 'Manager', 'employee'),
  field('workCountry', 'Work country', 'text'),
  field('workState', 'Work state', 'text'),
  field('workCity', 'Work city', 'text'),
  field('workArrangement', 'Work arrangement', 'choice', { options: ['onsite', 'hybrid', 'remote'] }),
  field('homeCountry', 'Home country', 'text'),
  field('homeState', 'Home state', 'text'),
  {
    key: 'tenureYears', label: 'Tenure (years)', type: 'number', source: 'computed',
    compute: (ctx) => {
      const from = tenureFrom(ctx)
      return from === null ? 0 : completedYears(from, ctx.date)
    },
  },
  {
    key: 'tenureDays', label: 'Tenure (days)', type: 'number', source: 'computed',
    compute: (ctx) => {
      const from = tenureFrom(ctx)
      return from === null ? 0 : daysBetween(from, ctx.date)
    },
  },
  {
    key: 'isManager', label: 'Manages people', type: 'yes_no', source: 'computed',
    compute: ({ employee, date, data }) => directReportsOn(data, employee.employeeId, date).length > 0,
  },
  {
    key: 'directReportCount', label: 'Direct reports', type: 'number', source: 'computed',
    compute: ({ employee, date, data }) => directReportsOn(data, employee.employeeId, date).length,
  },
]

/** Definition for a key: a registered attribute, or `custom.<key>` (always text). */
export function attributeDefinition(key: string): AttributeDefinition | undefined {
  const known = ATTRIBUTES.find((a) => a.key === key)
  if (known) return known
  if (!key.startsWith(CUSTOM_PREFIX) || key.length === CUSTOM_PREFIX.length) return undefined
  const name = key.slice(CUSTOM_PREFIX.length)
  return {
    key, label: name, type: 'text', source: 'computed',
    compute: ({ employee }) => {
      const v = employee.custom[name]
      return v === null || v === undefined ? null : String(v)
    },
  }
}

/** The value of an attribute for one employee on one date. Missing values are null. */
export function attributeValue(def: AttributeDefinition, ctx: AttributeContext): unknown {
  if (def.compute) return def.compute(ctx) ?? null
  if (!Object.prototype.hasOwnProperty.call(ctx.employee, def.key)) return null
  const record: Readonly<Record<string, unknown>> = { ...ctx.employee }
  return record[def.key] ?? null
}

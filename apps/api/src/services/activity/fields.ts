// Field-level before/after for one change_log entry: changed fields only, readable labels and values.
import { ATTRIBUTES, type ChangeLogEntry } from '@hr/core'
import { day, humanize, isRecord, type Names } from './names'

export interface FieldChange { label: string; before: string; after: string }
type Field = { key: string; label: string; show?: (v: unknown, n: Names) => string }

const date = (v: unknown) => (typeof v === 'string' ? day(v) : 'None')
const yesNo = (v: unknown) => (v === true ? 'Yes' : v === false ? 'No' : 'None')
const choice = (v: unknown) => (typeof v === 'string' ? humanize(v) : 'None')
const person = (v: unknown, n: Names) => (typeof v === 'string' ? n.employee(v) : 'None')
const people = (v: unknown, n: Names) => (Array.isArray(v) && v.length ? v.map((x) => (typeof x === 'string' ? n.employee(x) : String(x))).join(', ') : 'None')
const DATE_KEYS = new Set(['joinDate', 'exitDate'])

const EMPLOYEE: Field[] = [
  { key: 'name', label: 'Name' }, { key: 'title', label: 'Title' }, { key: 'email', label: 'Email' },
  ...ATTRIBUTES.filter((a) => a.source === 'field' && a.key !== 'employeeId').map((a): Field => ({
    key: a.key, label: a.label,
    show: a.type === 'employee' ? person : DATE_KEYS.has(a.key) || a.type === 'date' ? date : a.type === 'choice' && a.key !== 'level' ? choice : undefined,
  })),
  { key: 'validFrom', label: 'Effective from', show: date }, { key: 'changeNote', label: 'Note' },
]
const RULE: Field[] = [
  { key: 'name', label: 'Name' }, { key: 'version', label: 'Version' },
  { key: 'policyId', label: 'Policy', show: (v, n) => (typeof v === 'string' ? n.policy(v) : 'None') },
  { key: 'condition', label: 'Who', show: (v, n) => n.condition(v) },
  { key: 'effect', label: 'Effect', show: (v) => (v === 'exclude' ? 'Takes the policy away' : 'Gives the policy') },
  { key: 'priority', label: 'Priority' }, { key: 'isOverride', label: 'Manual override', show: yesNo },
  { key: 'validFrom', label: 'Starts', show: date }, { key: 'validTo', label: 'Ends', show: (v) => (v ? date(v) : 'No end') },
  { key: 'status', label: 'Status', show: choice },
]
const GROUP: Field[] = [
  { key: 'name', label: 'Name' }, { key: 'description', label: 'Description' },
  { key: 'condition', label: 'Who', show: (v, n) => n.condition(v) }, { key: 'validFrom', label: 'Effective from', show: date },
]
const PICKS: Field[] = [
  { key: 'include', label: 'Added', show: people }, { key: 'exclude', label: 'Excluded by hand', show: people }, { key: 'remove', label: 'Removed', show: people },
]
const ASSIGNMENT: Field[] = [
  { key: 'employeeId', label: 'Person', show: person }, { key: 'policyId', label: 'Policy', show: (v, n) => (typeof v === 'string' ? n.policy(v) : 'None') },
  { key: 'validFrom', label: 'From', show: date }, { key: 'validTo', label: 'Until', show: (v) => (v ? date(v) : 'No end') },
  { key: 'via', label: 'How', show: (v) => (v === 'override' ? 'Manual override' : v === 'default' ? 'Category default' : 'Rule') }, { key: 'reason', label: 'Why' },
]
const POLICY: Field[] = [
  { key: 'name', label: 'Name' }, { key: 'description', label: 'Description' },
  { key: 'categoryKey', label: 'Category', show: (v, n) => (typeof v === 'string' ? n.category(v) : 'None') },
  { key: 'active', label: 'Active', show: yesNo },
  { key: 'defaultPolicyId', label: 'Default policy', show: (v, n) => (typeof v === 'string' ? n.policy(v) : 'None') },
  { key: 'required', label: 'Required', show: yesNo },
]

function plain(v: unknown): string {
  if (v === null || v === undefined || v === '') return 'None'
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v)
  return JSON.stringify(v)
}

function settingsRows(before: Record<string, unknown>, after: Record<string, unknown>): FieldChange[] {
  const b = isRecord(before.settings) ? before.settings : {}
  const a = isRecord(after.settings) ? after.settings : {}
  return [...new Set([...Object.keys(b), ...Object.keys(a)])].sort()
    .map((k) => ({ label: `Setting: ${humanize(k)}`, before: plain(b[k]), after: plain(a[k]) }))
}

export function fieldChanges(e: ChangeLogEntry, n: Names): FieldChange[] {
  const before = isRecord(e.before) ? e.before : {}
  const after = isRecord(e.after) ? e.after : {}
  if (Array.isArray(after.rules) && Array.isArray(before.rules)) {
    // A reorder: one row per rule, priority before → after.
    const prio = (list: unknown[], key: unknown) => list.find((r) => isRecord(r) && r.ruleKey === key)
    return after.rules.filter(isRecord).map((r) => {
      const old = prio(before.rules as unknown[], r.ruleKey)
      return { label: String(r.name), before: `Priority ${isRecord(old) ? String(old.priority) : 'None'}`, after: `Priority ${String(r.priority)}` }
    }).filter((r) => r.before !== r.after)
  }
  const spec = { employee: EMPLOYEE, rule: RULE, group: GROUP, group_pick: PICKS, assignment: ASSIGNMENT, policy: POLICY }[e.objectType]
  const rows = spec.map((f) => {
    const show = f.show ?? plain
    const has = (o: Record<string, unknown>) => f.key in o
    return { label: f.label, before: has(before) ? show(before[f.key], n) : 'None', after: has(after) ? show(after[f.key], n) : 'None' }
  })
  const extra = e.objectType === 'policy' ? settingsRows(before, after) : []
  return [...rows, ...extra].filter((r) => r.before !== r.after)
}

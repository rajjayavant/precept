// One plain-English sentence per change_log entry, e.g.
// "Hannah Lee (HR) moved Priya Nair to San Francisco, CA, from 1 Jun 2026".
import type { ChangeLogEntry } from '@hr/core'
import { fieldChanges } from './fields'
import { day, isRecord, str, type Names } from './names'

export type ActivityKind = 'import' | 'daily' | 'employee' | 'rule' | 'reorder' | 'group' | 'picks' | 'policy' | 'category' | 'assignment'

const LOCATION = ['workCountry', 'workState', 'workCity']
const quote = (s: string) => `“${s}”`
const effectiveOf = (e: ChangeLogEntry) => /Effective (\d{4}-\d{2}-\d{2})/.exec(e.note ?? '')?.[1] ?? null
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export function kindOf(e: ChangeLogEntry): ActivityKind {
  if (e.note === 'Initial import' && e.causedBy === null) return 'import'
  if (e.objectType === 'assignment') return e.objectId.startsWith('time:') ? 'daily' : 'assignment'
  if (e.objectType === 'rule') return e.objectId.startsWith('order:') ? 'reorder' : 'rule'
  if (e.objectType === 'group_pick') return 'picks'
  if (e.objectType === 'policy') return e.objectId.startsWith('category:') ? 'category' : 'policy'
  return e.objectType
}

function employeeText(e: ChangeLogEntry, n: Names): string {
  const after = isRecord(e.after) ? e.after : {}
  const name = n.employee(e.objectId)
  if (e.action === 'created') return `added ${name}${str(after.title) ? ` as ${str(after.title)}` : ''}, starting ${day(str(after.joinDate))}`
  const before = isRecord(e.before) ? e.before : {}
  const changed = Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k]) && !['validFrom', 'validTo', 'changeNote'].includes(k))
  const from = `from ${day(str(after.validFrom))}`
  const moved = changed.some((k) => LOCATION.includes(k))
  const place = [after.workCity, after.workState ?? after.workCountry].filter((x): x is string => typeof x === 'string').join(', ')
  const others = fieldChanges(e, n).filter((f) => !['Effective from', 'Note', 'Work city', 'Work state', 'Work country'].includes(f.label))
    .map((f) => `${f.label.toLowerCase()} ${f.before} → ${f.after}`)
  if (moved) return `moved ${name} to ${place}${others.length ? ` (also ${list(others)})` : ''}, ${from}`
  if (others.length) return `changed ${name}: ${list(others)}, ${from}`
  return `updated ${name}'s record, ${from}`
}

function ruleText(e: ChangeLogEntry, n: Names): string {
  const after = isRecord(e.after) ? e.after : {}
  const before = isRecord(e.before) ? e.before : {}
  const name = quote(str(after.name) ?? str(before.name) ?? n.rule(e.objectId))
  const version = typeof after.version === 'number' ? ` (v${after.version})` : ''
  if (e.action === 'ended') return e.after === null ? `discarded the draft of rule ${name}` : `ended rule ${name} from ${day(str(after.validTo))}`
  if (after.status === 'draft') return `saved a draft of rule ${name}${version}`
  if (e.action === 'created') return `created rule ${name}, giving ${n.policy(String(after.policyId))}`
  if (before.status === 'draft' && before.version === after.version) return `activated rule ${name}${version}`
  const what = fieldChanges(e, n).filter((f) => ['Who', 'Priority', 'Policy', 'Effect', 'Manual override', 'Name'].includes(f.label))
    .map((f) => (f.label === 'Who' ? `${f.before} → ${f.after}` : `${f.label.toLowerCase()} ${f.before} → ${f.after}`))
  return `edited rule ${name}${version}${what.length ? `: ${what.join('; ')}` : ''}`
}

function reorderText(e: ChangeLogEntry, n: Names): string {
  const after = isRecord(e.after) ? e.after : {}
  const rules = Array.isArray(after.rules) ? after.rules.filter(isRecord).map((r) => quote(String(r.name))) : []
  const tier = after.isOverride === true ? 'manual overrides' : 'rules'
  return `reordered the ${n.category(String(after.categoryKey))} ${tier}: ${rules.join(', then ')}, from ${day(effectiveOf(e))}`
}

function picksText(e: ChangeLogEntry, n: Names): string {
  const after = isRecord(e.after) ? e.after : {}
  const group = quote(n.group(e.objectId))
  if (e.action === 'created') {
    const who = n.employee(String(after.employeeId))
    return after.mode === 'exclude' ? `excluded ${who} from ${group} by hand` : `picked ${who} for ${group}`
  }
  const names = (k: string) => (Array.isArray(after[k]) ? (after[k] as unknown[]).map((x) => n.employee(String(x))) : [])
  const parts = [
    names('include').length ? `added ${list(names('include'))} to ${group}` : '',
    names('exclude').length ? `excluded ${list(names('exclude'))} from ${group}` : '',
    names('remove').length ? `took ${list(names('remove'))} off the hand-picked list of ${group}` : '',
  ].filter(Boolean)
  return `${parts.join('; ') || `changed the picks of ${group}`}, from ${day(effectiveOf(e))}`
}

function dailyText(e: ChangeLogEntry): string {
  const after = isRecord(e.after) ? e.after : {}
  const people = Array.isArray(after.employees) ? after.employees.length : 0
  if (people === 0) return 'ran the daily update; nobody’s policies changed'
  const reasons = Array.isArray(after.reasons) ? after.reasons.filter(isRecord).map((r) => String(r.reason)) : []
  const why = reasons.length && reasons.every((r) => r.startsWith('Tenure reaches')) ? 'for tenure anniversaries' : 'for dated changes'
  return `updated ${people} ${people === 1 ? 'person' : 'people'} ${why}`
}

function assignmentText(e: ChangeLogEntry, n: Names): string {
  const row = isRecord(e.after) ? e.after : isRecord(e.before) ? e.before : {}
  const who = n.employee(String(row.employeeId))
  const policy = n.policy(String(row.policyId))
  if (e.action === 'assigned') return `${who} gained ${policy} from ${day(str(row.validFrom))}`
  if (e.after === null) return `${who}’s ${policy} from ${day(str(row.validFrom))} was replanned`
  return `${who} lost ${policy} from ${day(str(row.validTo))}`
}

function groupText(e: ChangeLogEntry, n: Names): string {
  const after = isRecord(e.after) ? e.after : {}
  const name = quote(str(after.name) ?? n.group(e.objectId))
  return e.action === 'created' ? `created group ${name}` : `changed the definition of group ${name}, from ${day(str(after.validFrom))}`
}

function policyText(e: ChangeLogEntry, n: Names, kind: ActivityKind): string {
  const after = isRecord(e.after) ? e.after : {}
  const before = isRecord(e.before) ? e.before : {}
  if (kind === 'category') {
    const what = fieldChanges(e, n).map((f) => `${f.label.toLowerCase()} ${f.before} → ${f.after}`)
    return `changed the ${n.category(e.objectId.replace(/^category:/, ''))} category: ${list(what)}, from ${day(effectiveOf(e))}`
  }
  const name = quote(str(after.name) ?? str(before.name) ?? n.policy(e.objectId))
  if (e.action === 'created') return `added policy ${name} to ${n.category(String(after.categoryKey))}`
  if (before.active === true && after.active === false) return `turned off policy ${name}, from ${day(effectiveOf(e))}`
  if (before.active === false && after.active === true) return `turned on policy ${name}, from ${day(effectiveOf(e))}`
  const what = fieldChanges(e, n).map((f) => f.label.toLowerCase())
  return `edited policy ${name}${what.length ? ` (${list(what)})` : ''}`
}

/** Effects are written without the actor ("Priya Nair gained ..."); everything else starts with who did it. */
export function sentence(e: ChangeLogEntry, n: Names): string {
  const kind = kindOf(e)
  if (kind === 'assignment') return assignmentText(e, n)
  const body = {
    import: () => 'imported the initial company data',
    daily: () => dailyText(e),
    employee: () => employeeText(e, n),
    rule: () => ruleText(e, n),
    reorder: () => reorderText(e, n),
    group: () => groupText(e, n),
    picks: () => picksText(e, n),
    policy: () => policyText(e, n, kind),
    category: () => policyText(e, n, kind),
  }[kind]()
  return `${n.actor(e.actorId)} ${body}`
}

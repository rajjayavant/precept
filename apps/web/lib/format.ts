// Plain-language labels for HR users.
import type { Employee, ResolvedPolicy, RuleOutcome } from '@hr/core'

export const VIA_LABEL: Record<ResolvedPolicy['via'], string> = { rule: 'Rule', override: 'Manual override', default: 'Default' }

export const OUTCOME_LABEL: Record<RuleOutcome, string> = {
  won: 'Applies',
  outranked: 'Also matched, but a higher-priority rule wins',
  blocked: 'Matched, but blocked by an exclusion',
  blocking: 'Blocks this policy',
  no_match: "Doesn't match",
  not_in_effect: 'Not in effect on this date',
}

export const STATUS_LABEL: Record<Employee['status'], string> = {
  pre_hire: 'Starting soon', active: 'Active', on_leave: 'On leave', terminated: 'Left',
}

export const CHOICE_LABEL: Record<string, string> = {
  full_time: 'Full-time', part_time: 'Part-time', contractor: 'Contractor', hourly: 'Hourly', salaried: 'Salaried',
  onsite: 'On-site', hybrid: 'Hybrid', remote: 'Remote', ...STATUS_LABEL,
}

export const label = (value: string) => CHOICE_LABEL[value] ?? value

export function location(city: string | null, state: string | null, country: string): string {
  return [city, state, country].filter(Boolean).join(', ')
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "10 Dec 2026"; deterministic on server and client (no locale or timezone). */
export function formatDate(date: string | null | undefined, open = 'ongoing'): string {
  if (!date) return open
  const [y, m, d] = date.slice(0, 10).split('-')
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? m} ${y}`
}

export const slug = (text: string, sep = '_') =>
  text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`^${sep}+|${sep}+$`, 'g'), '')

export const GROUP_MODE_LABEL: Record<'condition' | 'picked' | 'both', string> = {
  condition: 'By conditions', picked: 'Hand-picked', both: 'Conditions and hand-picked',
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

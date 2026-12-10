// A change's assignment effects, summarised per person:
// "Priya Nair: switched Holiday calendar from India Holidays to US Holidays; gained CA Meal Break Policy".
import type { ChangeLogEntry, Id } from '@hr/core'
import { isRecord, type Names } from './names'

export interface PersonEffect { employeeId: Id; name: string; summary: string; switched: { category: string; from: string; to: string }[]; gained: string[]; lost: string[]; renewed: string[] }

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export function effectsByPerson(effects: ChangeLogEntry[], n: Names): PersonEffect[] {
  const byPerson = new Map<Id, { gained: Set<Id>; lost: Set<Id> }>()
  for (const e of effects) {
    if (e.objectType !== 'assignment') continue
    const row = isRecord(e.after) ? e.after : isRecord(e.before) ? e.before : null
    if (!row || typeof row.employeeId !== 'string' || typeof row.policyId !== 'string') continue
    const p = byPerson.get(row.employeeId) ?? { gained: new Set<Id>(), lost: new Set<Id>() }
    ;(e.action === 'assigned' ? p.gained : p.lost).add(row.policyId)
    byPerson.set(row.employeeId, p)
  }
  const order = (id: Id) => n.data.categories.find((c) => c.categoryKey === n.categoryOfPolicy(id))?.sortOrder ?? 999
  const limitOf = (id: Id) => n.data.categories.find((c) => c.categoryKey === n.categoryOfPolicy(id))?.limit
  return [...byPerson.entries()].map(([employeeId, p]) => {
    const renewed = [...p.gained].filter((id) => p.lost.has(id))
    let gained = [...p.gained].filter((id) => !p.lost.has(id))
    let lost = [...p.lost].filter((id) => !p.gained.has(id))
    const switched: PersonEffect['switched'] = []
    for (const to of [...gained]) {
      const from = lost.find((l) => limitOf(l) === 'one' && n.categoryOfPolicy(l) === n.categoryOfPolicy(to))
      if (!from) continue
      switched.push({ category: n.category(n.categoryOfPolicy(to) ?? ''), from: n.policy(from), to: n.policy(to) })
      gained = gained.filter((g) => g !== to); lost = lost.filter((l) => l !== from)
    }
    const names = (ids: Id[]) => ids.sort((a, b) => order(a) - order(b) || n.policy(a).localeCompare(n.policy(b))).map(n.policy)
    const result = { gained: names(gained), lost: names(lost), renewed: names(renewed) }
    const parts = [
      ...switched.map((s) => `switched ${s.category} from ${s.from} to ${s.to}`),
      result.gained.length ? `gained ${list(result.gained)}` : '',
      result.lost.length ? `lost ${list(result.lost)}` : '',
      result.renewed.length ? `kept ${list(result.renewed)} for a new reason` : '',
    ].filter(Boolean)
    const name = n.employee(employeeId)
    return { employeeId, name, summary: `${name}: ${parts.join('; ')}`, switched, ...result }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

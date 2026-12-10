'use client'
import { Search, UserX } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Avatar } from '@/components/employees/Avatar'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/format'
import type { GroupMember, GroupPickView, Person } from '@/lib/types'
import { AddPeopleDialog } from './AddPeopleDialog'
import { RemovePickDialog } from './RemovePickDialog'

interface Props {
  groupId: string; groupName: string; members: GroupMember[]; picksOnDate: GroupPickView[]
  people: Person[]; date: string; today: string; names: Record<string, string>
}

const HOW: Record<GroupMember['via'], string> = { condition: 'Matches conditions', picked: 'Picked' }

/** Members on the date, how each is in, people excluded by hand, and pick actions. */
export function MembersPanel({ groupId, groupName, members, picksOnDate, people, date, today, names }: Props) {
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const rows = needle ? members.filter((m) => m.name.toLowerCase().includes(needle)) : members
  const excluded = picksOnDate.filter((p) => p.mode === 'exclude')
  const pickFor = (id: string) => picksOnDate.find((p) => p.employeeId === id && p.mode === 'include')
  const remove = (p: GroupPickView) => <RemovePickDialog groupId={groupId} employeeId={p.employeeId} name={p.name} mode={p.mode} today={today} names={names} />

  return (
    <section aria-labelledby="members-title" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="members-title" className="text-section">Members on {formatDate(date)}</h2>
          <p aria-live="polite" className="text-caption text-fg-muted">{needle ? `${rows.length} of ${members.length} match “${q.trim()}”` : `${members.length} ${members.length === 1 ? 'person' : 'people'}`}</p>
        </div>
        <AddPeopleDialog groupId={groupId} groupName={groupName} people={people} today={today} names={names} />
      </div>
      <div className="relative max-w-sm">
        <label htmlFor="member-search" className="sr-only">Search members by name</label>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted" />
        <Input id="member-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search members" className="h-9 pl-9" />
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl border bg-surface-1 p-5 lg:p-6 text-caption text-fg-muted">{needle ? 'No members match.' : 'No one is in this group on this date.'}</p>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-surface-1">
          <table className="w-full text-left">
            <thead className="border-b border-subtle text-micro text-fg-muted max-sm:sr-only">
              <tr><th scope="col" className="px-4 py-2 font-medium">Name</th><th scope="col" className="px-4 py-2 font-medium">How they&apos;re in</th><th scope="col" className="px-4 py-2 text-right font-medium"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const pick = pickFor(m.employeeId)
                return (
                  <tr key={m.employeeId} className="border-b border-subtle last:border-0 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:px-3 max-sm:py-2">
                    <td className="px-4 py-2.5 max-sm:w-full max-sm:p-0">
                      <Link href={`/employees/${m.employeeId}`} className="inline-flex items-center gap-2.5 font-medium text-fg hover:underline"><Avatar name={m.name} />{m.name}</Link>
                    </td>
                    <td className="px-4 py-2.5 max-sm:p-0">
                      <Badge variant={m.via === 'picked' ? 'blue' : 'outline'}>{HOW[m.via]}</Badge>
                      {pick && <span className="ml-2 text-caption text-fg-muted">since <span className="font-mono">{formatDate(pick.validFrom)}</span></span>}
                    </td>
                    <td className="px-4 py-2.5 text-right max-sm:ml-auto max-sm:p-0">{pick && remove(pick)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {excluded.length > 0 && (
        <div className="rounded-xl border bg-surface-1 p-5 lg:p-6">
          <h3 className="flex items-center gap-2 text-micro text-fg-muted"><UserX aria-hidden className="size-3.5" />Excluded by hand</h3>
          <p className="mt-1 text-caption text-fg-2">Kept out of the group even if they match its conditions.</p>
          <ul className="mt-2 divide-y divide-subtle">
            {excluded.map((p) => (
              <li key={p.employeeId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/employees/${p.employeeId}`} className="inline-flex items-center gap-2.5 text-fg hover:underline"><Avatar name={p.name} />{p.name}</Link>
                <span className="flex items-center gap-2 text-caption text-fg-muted">since <span className="font-mono">{formatDate(p.validFrom)}</span>{remove(p)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

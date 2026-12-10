'use client'
import { Search } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { EmptyState } from '@/components/brand/EmptyState'
import { Keycap } from '@/components/brand/Keycap'
import { StatusBadge } from '@/components/policy/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { location } from '@/lib/format'
import type { EmployeeListItem } from '@/lib/types'
import { Avatar } from './Avatar'

/** Searchable list: a quiet table from 768px, stacked cards below (no horizontal scroll at 320px). */
export function EmployeeTable({ employees, dateQuery }: { employees: EmployeeListItem[]; dateQuery: string }) {
  const [q, setQ] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.key === '/' && !(t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)))) { e.preventDefault(); input.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const needle = q.trim().toLowerCase()
  const rows = needle ? employees.filter((e) => [e.name, e.title, e.department, e.level].some((v) => v.toLowerCase().includes(needle))) : employees
  const href = (id: string) => `/employees/${id}${dateQuery}`

  return (
    <div className="space-y-3">
      <div className="relative max-w-md">
        <label htmlFor="people-search" className="sr-only">Search people by name, title, department or level</label>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted" />
        <Input id="people-search" ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" className="h-9 pr-10 pl-9" aria-keyshortcuts="/" aria-controls="people-results" />
        <Keycap className="absolute top-1/2 right-2.5 -translate-y-1/2">/</Keycap>
      </div>
      <p id="people-count" aria-live="polite" className="text-caption text-fg-muted">
        {needle ? `${rows.length} of ${employees.length} people match “${q.trim()}”` : `${employees.length} people`}
      </p>
      {rows.length === 0 ? (
        <EmptyState title="No one matches that search" body="Try a first name, a department or a level like IC3." action={<Button variant="secondary" size="sm" onClick={() => setQ('')}>Clear search</Button>} />
      ) : (
        <div id="people-results">
          <table className="hidden w-full border-separate border-spacing-0 overflow-hidden rounded-xl border bg-surface-1 md:table">
            <caption className="sr-only">Employees</caption>
            <thead>
              <tr className="text-left text-micro text-fg-muted">
                {['Name', 'Title', 'Level', 'Department', 'Works in', 'Status'].map((h) => <th key={h} scope="col" className="border-b border-subtle px-4 py-2.5 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.employeeId} className="relative transition-colors duration-[120ms] hover:bg-surface-2 has-[a:focus-visible]:bg-surface-2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-blue [&:not(:last-child)>td]:border-b">
                  <td className="px-4 py-2.5">
                    <Link href={href(e.employeeId)} className="flex items-center gap-2.5 font-medium text-fg after:absolute after:inset-0 focus-visible:outline-none! focus-visible:shadow-none!">
                      <Avatar name={e.name} />{e.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-fg-2">{e.title}</td>
                  <td className="px-4 py-2.5 font-mono text-[13px] text-fg-2">{e.level}</td>
                  <td className="px-4 py-2.5 text-fg-2">{e.department}</td>
                  <td className="px-4 py-2.5 text-fg-2">{location(null, e.workState, e.workCountry)}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={e.status} employed={e.employed} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="rounded-xl border bg-surface-1 px-2 py-2 md:hidden [&>li+li]:border-t [&>li+li]:border-subtle" aria-label="Employees">
            {rows.map((e) => (
              <li key={e.employeeId}>
                <Link href={href(e.employeeId)} className="flex items-start gap-3 rounded-md px-3 py-3 transition-colors duration-[120ms] hover:bg-surface-2">
                  <Avatar name={e.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-fg">{e.name}</span>
                      <StatusBadge status={e.status} employed={e.employed} />
                    </span>
                    <span className="block text-caption text-fg-2">{e.title} · <span className="font-mono">{e.level}</span></span>
                    <span className="block text-caption text-fg-muted">{e.department} · {location(null, e.workState, e.workCountry)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

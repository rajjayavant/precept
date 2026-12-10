'use client'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface Crumb { label: string; href: string }

function crumbsFor(path: string, names: Record<string, string>): Crumb[] {
  const [section, id, sub] = path.split('/').filter(Boolean)
  if (section === 'employees') {
    const out: Crumb[] = [{ label: 'Employees', href: '/employees' }]
    if (id === 'new') out.push({ label: 'Add employee', href: path })
    else if (id) {
      out.push({ label: names[id] ?? 'Employee', href: `/employees/${id}` })
      if (sub === 'edit') out.push({ label: 'Edit', href: path })
    }
    return out
  }
  if (section === 'rules') {
    const out: Crumb[] = [{ label: 'Rules', href: '/rules' }]
    if (id === 'new') out.push({ label: 'New rule', href: path })
    else if (id) {
      out.push({ label: names[id] ?? 'Rule', href: `/rules/${id}` })
      if (sub === 'edit') out.push({ label: 'Edit', href: path })
    }
    return out
  }
  if (section === 'groups') {
    const out: Crumb[] = [{ label: 'Groups', href: '/groups' }]
    if (id === 'new') out.push({ label: 'New group', href: path })
    else if (id) out.push({ label: names[id] ?? 'Group', href: path })
    return out
  }
  if (section === 'settings') return [{ label: 'Policies and setup', href: '/settings/policies' }]
  if (section === 'activity') {
    const out: Crumb[] = [{ label: 'Activity', href: '/activity' }]
    if (id) out.push({ label: 'Change details', href: path })
    return out
  }
  return []
}

export function Breadcrumbs({ names }: { names: Record<string, string> }) {
  const crumbs = crumbsFor(usePathname(), names)
  if (crumbs.length === 0) return null
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-caption text-fg-muted">
        {crumbs.map((c, i) => (
          <li key={c.href} className={i < crumbs.length - 1 ? 'hidden shrink-0 items-center gap-1.5 sm:flex' : 'flex min-w-0 items-center gap-1.5'}>
            {i > 0 && <ChevronRight aria-hidden className="hidden size-3.5 shrink-0 sm:block" />}
            {i === crumbs.length - 1
              ? <span aria-current="page" className="truncate text-fg">{c.label}</span>
              : <Link href={c.href} className="hover:text-fg">{c.label}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

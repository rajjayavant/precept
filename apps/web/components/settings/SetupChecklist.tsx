import { CircleCheck, CircleX } from 'lucide-react'
import Link from 'next/link'
import type { SetupStatus } from '@/lib/types'

const LINK = 'text-blue underline decoration-blue/50 hover:decoration-blue'

/** The admin's setup checklist. Each failing item says what's wrong and links to where to fix it. */
export function SetupChecklist({ status }: { status: SetupStatus }) {
  const fix = (key: string) => {
    switch (key) {
      case 'defaults': {
        const first = status.categoriesWithoutDefault[0]
        return first ? <a className={LINK} href={`#category-${first.categoryKey}`}>Set a default for {first.label}</a> : null
      }
      case 'coverage': return <a className={LINK} href="#missing-people">View who</a>
      case 'policies_used': return <Link className={LINK} href="/rules/new">Add a rule</Link>
      case 'daily_update': return <Link className={LINK} href="/activity">Run it from Activity</Link>
      default: return null
    }
  }
  const done = status.checks.filter((c) => c.ok).length
  return (
    <section aria-labelledby="setup-title" className="rounded-xl border bg-surface-1 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="setup-title" className="text-section">Setup checklist</h2>
        <p className="text-caption text-fg-muted">{done} of {status.checks.length} done</p>
      </div>
      <ul className="mt-3 space-y-2">
        {status.checks.map((c) => (
          <li key={c.key} className="flex gap-3 rounded-lg border bg-canvas p-3">
            {c.ok ? <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-success" /> : <CircleX aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />}
            <div className="min-w-0">
              <p className="text-fg"><span className="sr-only">{c.ok ? 'Done: ' : 'Needs attention: '}</span>{c.title}</p>
              <p className="text-caption text-fg-2">{c.detail}{!c.ok && <> · {fix(c.key)}</>}</p>
            </div>
          </li>
        ))}
      </ul>
      {status.peopleMissingPolicies.length > 0 && (
        <details id="missing-people" className="mt-3 rounded-lg border bg-canvas p-3">
          <summary className="cursor-pointer text-caption font-medium text-fg-2">People missing a required policy ({status.peopleMissingPolicies.length})</summary>
          <ul className="mt-2 space-y-1 text-caption">
            {status.peopleMissingPolicies.map((p) => (
              <li key={p.employeeId}><Link className={LINK} href={`/employees/${p.employeeId}`}>{p.name}</Link> <span className="text-fg-2">has no {p.categories.join(', ')}</span></li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

import { Pencil } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import type { RuleView } from '@/lib/types'
import { DraftActions } from './DraftActions'
import { RuleCard } from './RuleCard'

export type DraftView = RuleView & { categoryLabel: string }

/** Every open draft in one place, opened from the "N drafts" badge on the rules page. */
export function DraftsPanel({ drafts, names }: { drafts: DraftView[]; names: Record<string, string> }) {
  return (
    <section id="drafts" aria-labelledby="drafts-title" className="mb-4 rounded-xl border border-warn/40 bg-canvas p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="drafts-title" className="text-section">Drafts</h2>
        <Button asChild variant="ghost" size="sm" className="ml-auto"><Link href="/rules" scroll={false}>Hide drafts</Link></Button>
      </div>
      <p className="mt-1 text-caption text-fg-2">Saved but not active. Nothing changes for anyone until you activate one.</p>
      <ul className="mt-3 space-y-2">
        {drafts.map((d) => (
          <RuleCard key={d.ruleId} rule={d} context={d.categoryLabel} actions={
            <>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/rules/${d.ruleKey}/edit?draft=1`} aria-label={`Edit draft ${d.name}`}><Pencil aria-hidden />Edit</Link>
              </Button>
              <DraftActions draft={d} names={names} size="sm" />
            </>
          } />
        ))}
      </ul>
    </section>
  )
}

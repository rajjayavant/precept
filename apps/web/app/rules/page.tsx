import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { GrainBand } from '@/components/brand/GrainBand'
import { CategorySection } from '@/components/rules/CategorySection'
import { DraftsPanel, type DraftView } from '@/components/rules/DraftsPanel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

export const metadata: Metadata = { title: 'Rules' }

export default async function RulesPage({ searchParams }: { searchParams: Promise<{ drafts?: string }> }) {
  const [{ drafts: showParam }, { today }, categories, people, groups] = await Promise.all([searchParams, api.health(), api.rules(), api.people(), api.groups()])
  const drafts: DraftView[] = categories.flatMap((c) => c.rules.filter((r) => r.status === 'draft').map((r) => ({ ...r, categoryLabel: c.label })))
  const showDrafts = drafts.length > 0 && showParam === '1'
  const draftCount = `${drafts.length} ${drafts.length === 1 ? 'draft' : 'drafts'}`
  const names = Object.fromEntries([...people.map((p) => [p.employeeId, p.name]), ...groups.map((g) => [g.groupId, g.name])])
  return (
    <>
      <GrainBand className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border bg-surface-1 p-4 sm:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-page-title">Rules</h1>
              {drafts.length > 0 && (
                <Link href={showDrafts ? '/rules' : '/rules?drafts=1'} scroll={false} className="inline-flex min-h-6 items-center rounded-full"
                  aria-label={showDrafts ? `Hide ${draftCount}` : `Show ${draftCount}`}>
                  <Badge variant="warn" className="cursor-pointer transition-colors duration-[120ms] hover:bg-warn/20">{draftCount}</Badge>
                </Link>
              )}
            </div>
            <p className="mt-1 max-w-2xl text-fg-2">
              Rules decide who gets which policy. Higher in the list wins: manual overrides first, then the lowest priority number.
            </p>
          </div>
          <Button asChild><Link href="/rules/new"><Plus aria-hidden />New rule</Link></Button>
        </div>
      </GrainBand>
      {showDrafts && <DraftsPanel drafts={drafts} names={names} />}
      <div className="space-y-4">{categories.map((c) => <CategorySection key={c.categoryKey} category={c} today={today} names={names} />)}</div>
    </>
  )
}

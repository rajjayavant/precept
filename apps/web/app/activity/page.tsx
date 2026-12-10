import type { ChangeLogEntry } from '@hr/core'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ActivityFeed } from '@/components/activity/ActivityFeed'
import { ActivityFilters } from '@/components/activity/ActivityFilters'
import { DailyUpdateCard } from '@/components/activity/DailyUpdateCard'
import { EmptyState } from '@/components/brand/EmptyState'
import { GrainBand } from '@/components/brand/GrainBand'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import type { ActivityFilter } from '@/lib/types'

export const metadata: Metadata = { title: 'Activity' }

type Search = { objectType?: ChangeLogEntry['objectType']; objectId?: string; actorId?: string; employeeId?: string; from?: string; to?: string; cursor?: string }

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const filter: ActivityFilter = { objectType: sp.objectType, objectId: sp.objectId, actorId: sp.actorId, employeeId: sp.employeeId, from: sp.from, to: sp.to }
  const [{ today }, page, runs, people, users] = await Promise.all([
    api.health(), api.changes({ ...filter, cursor: sp.cursor, limit: 30 }), api.jobRuns(), api.people(), api.users(),
  ])
  const query = (extra: Record<string, string | undefined>) =>
    new URLSearchParams(Object.entries({ ...filter, ...extra }).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString()
  return (
    <>
      <GrainBand className="mb-6">
        <div className="rounded-xl border bg-surface-1 p-4 sm:p-6">
          <h1 className="text-page-title">Activity</h1>
          <p className="mt-1 max-w-2xl text-fg-2">Every change, who made it, and which policies it moved. Newest first.</p>
        </div>
      </GrainBand>
      <div className="space-y-4">
        <DailyUpdateCard runs={runs} today={today} />
        <ActivityFilters value={filter} people={people} actors={users.map((u) => ({ userId: u.userId, name: u.name }))} />
        {sp.cursor && <p className="text-caption"><Link className="text-blue underline decoration-blue/50 hover:decoration-blue" href={`/activity?${query({})}`}>Back to the newest changes</Link></p>}
        {page.entries.length === 0
          ? <EmptyState title="No changes match" body="Try a wider date range or clear the filters." action={<Button asChild variant="secondary"><Link href="/activity">Clear filters</Link></Button>} />
          : <ActivityFeed entries={page.entries} today={today} />}
        {page.nextCursor && (
          <div className="flex justify-center">
            <Button asChild variant="secondary"><Link href={`/activity?${query({ cursor: page.nextCursor })}`}>Show older changes</Link></Button>
          </div>
        )}
      </div>
    </>
  )
}

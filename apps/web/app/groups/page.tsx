import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EmptyState } from '@/components/brand/EmptyState'
import { GrainBand } from '@/components/brand/GrainBand'
import { GroupCard } from '@/components/groups/GroupCard'
import { AsOfDatePicker } from '@/components/shell/AsOfDatePicker'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'

export const metadata: Metadata = { title: 'Groups' }

export default async function GroupsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams
  const [{ today }, groups] = await Promise.all([api.health(), api.groups(date)])
  return (
    <>
      <GrainBand className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border bg-surface-1 p-4 sm:p-6">
          <div className="min-w-0">
            <h1 className="text-page-title">Groups</h1>
            <p className="mt-1 max-w-2xl text-fg-2">Named sets of people. Rules can target a group instead of repeating conditions.</p>
            <p className="mt-1 text-caption text-fg-muted">Member counts as of <span className="font-mono">{formatDate(date ?? today)}</span>.</p>
          </div>
          <Button asChild><Link href="/groups/new"><Plus aria-hidden />New group</Link></Button>
        </div>
      </GrainBand>
      <Suspense fallback={null}><AsOfDatePicker today={today} id="as-of-page" className="mb-4 flex items-center gap-2 sm:hidden" /></Suspense>
      {groups.length === 0
        ? <EmptyState title="No groups yet" body="Create a group to target the same people from several rules." action={<Button asChild variant="secondary"><Link href="/groups/new">New group</Link></Button>} />
        : <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{groups.map((g) => <GroupCard key={g.groupId} group={g} dateQuery={date ? `?date=${date}` : ''} />)}</ul>}
    </>
  )
}

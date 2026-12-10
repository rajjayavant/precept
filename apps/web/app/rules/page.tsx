import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { GrainBand } from '@/components/brand/GrainBand'
import { CategorySection } from '@/components/rules/CategorySection'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

export const metadata: Metadata = { title: 'Rules' }

export default async function RulesPage() {
  const [{ today }, categories, people, groups] = await Promise.all([api.health(), api.rules(), api.people(), api.groups()])
  const names = Object.fromEntries([...people.map((p) => [p.employeeId, p.name]), ...groups.map((g) => [g.groupId, g.name])])
  return (
    <>
      <GrainBand className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border bg-surface-1 p-4 sm:p-6">
          <div className="min-w-0">
            <h1 className="text-page-title">Rules</h1>
            <p className="mt-1 max-w-2xl text-fg-2">
              Rules decide who gets which policy. Higher in the list wins: manual overrides first, then the lowest priority number.
            </p>
          </div>
          <Button asChild><Link href="/rules/new"><Plus aria-hidden />New rule</Link></Button>
        </div>
      </GrainBand>
      <div className="space-y-4">{categories.map((c) => <CategorySection key={c.categoryKey} category={c} today={today} names={names} />)}</div>
    </>
  )
}

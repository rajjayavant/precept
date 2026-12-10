import type { Metadata } from 'next'
import { GrainBand } from '@/components/brand/GrainBand'
import { CategoryPolicies } from '@/components/settings/CategoryPolicies'
import { PolicyDialog } from '@/components/settings/PolicyDialog'
import { SetupChecklist } from '@/components/settings/SetupChecklist'
import { api } from '@/lib/api'

export const metadata: Metadata = { title: 'Policies and setup' }

export default async function PolicySettingsPage() {
  const [{ today }, categories, status, people] = await Promise.all([api.health(), api.categories(), api.setupStatus(), api.people()])
  const names = Object.fromEntries(people.map((p) => [p.employeeId, p.name]))
  const unused = new Set(status.unusedPolicies.map((p) => p.policyId))
  return (
    <>
      <GrainBand className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border bg-surface-1 p-4 sm:p-6">
          <div className="min-w-0">
            <h1 className="text-page-title">Policies and setup</h1>
            <p className="mt-1 max-w-2xl text-fg-2">The policies your company offers, each category&apos;s default, and what still needs setting up.</p>
          </div>
          <PolicyDialog categories={categories} />
        </div>
      </GrainBand>
      <div className="space-y-4">
        <SetupChecklist status={status} />
        {categories.map((c) => <CategoryPolicies key={c.categoryKey} category={c} categories={categories} today={today} names={names} unused={unused} />)}
      </div>
    </>
  )
}

import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmployeeHeader } from '@/components/employees/EmployeeHeader'
import { HistoryTimeline } from '@/components/employees/HistoryTimeline'
import { PageTabs } from '@/components/employees/PageTabs'
import { GroupChips } from '@/components/policy/GroupChips'
import { PolicyGrid } from '@/components/policy/PolicyGrid'
import { AsOfDatePicker } from '@/components/shell/AsOfDatePicker'
import { api } from '@/lib/api'
import { changesBy } from '@/lib/change-links'
import { formatDate } from '@/lib/format'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string; tab?: string }> }

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ id }, { tab }] = await Promise.all([params, searchParams])
  const { history } = await api.employee(id)
  return { title: `${history.at(-1)?.name ?? 'Employee'} · ${tab === 'history' ? 'History' : 'Policies'}` }
}

export default async function EmployeePage({ params, searchParams }: Props) {
  const { id } = await params
  const { date: asked, tab } = await searchParams
  const { today } = await api.health()
  const date = asked || today
  const [{ record }, result] = await Promise.all([api.employee(id, date), api.policies(id, date)])
  const qs = (t?: string) => { const p = new URLSearchParams({ ...(date !== today ? { date } : {}), ...(t ? { tab: t } : {}) }).toString(); return p ? `?${p}` : '' }
  const history = tab === 'history'

  return (
    <>
      <EmployeeHeader record={record} result={result} date={date} today={today} />
      <Suspense fallback={null}><AsOfDatePicker today={today} id="as-of-page" className="mb-4 flex items-center gap-2 sm:hidden" /></Suspense>
      <PageTabs label="Employee sections" tabs={[
        { href: `/employees/${id}${qs()}`, label: `Policies on ${formatDate(date)}`, active: !history },
        { href: `/employees/${id}${qs('history')}`, label: 'History', active: history },
      ]} />
      {history ? <HistorySection id={id} /> : (
        <div className="space-y-6">
          <section aria-labelledby="groups-title">
            <h2 id="groups-title" className="mb-2 text-section">Groups</h2>
            <GroupChips groups={result.groups} />
          </section>
          <section aria-labelledby="policies-title">
            <h2 id="policies-title" className="mb-3 text-section">Policies</h2>
            <PolicyGrid result={result} />
          </section>
        </div>
      )}
    </>
  )
}

async function HistorySection({ id }: { id: string }) {
  const [{ history }, assignments, log] = await Promise.all([api.employee(id), api.assignments(id), api.changes({ objectType: 'employee', objectId: id, limit: 200 })])
  return (
    <section aria-labelledby="history-title">
      <h2 id="history-title" className="text-section">History</h2>
      <p className="mb-4 text-caption text-fg-muted">Record changes and policy assignments, newest first. Recorded up to today.</p>
      <HistoryTimeline history={history} assignments={assignments} recordChanges={changesBy(log.entries, 'validFrom')} />
    </section>
  )
}

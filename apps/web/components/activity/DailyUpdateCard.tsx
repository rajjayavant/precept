'use client'
import { CalendarClock, CircleAlert, CircleCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { formatDate, plural } from '@/lib/format'
import type { JobRun } from '@/lib/types'

/** When the daily update (tenure anniversaries, dated changes) last ran, and a Run now button. */
export function DailyUpdateCard({ runs, today }: { runs: JobRun[]; today: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const last = runs.find((r) => r.status !== 'running')
  const ok = last?.status === 'succeeded'
  const ranToday = ok && last.toDate >= today
  const run = async () => {
    setBusy(true)
    try {
      const r = await api.runDailyJob()
      toast.success(r.skipped ? 'Already up to date: the daily update ran today.' : `Daily update finished. ${plural(r.run?.employeesSynced ?? 0, 'person', 'people')} updated.`)
      router.refresh()
    } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(false) }
  }
  return (
    <section aria-labelledby="daily-title" className="flex flex-wrap items-center gap-4 rounded-xl border bg-surface-1 p-5 lg:p-6">
      <CalendarClock aria-hidden className="size-5 text-blue" />
      <div className="min-w-0 flex-1">
        <h2 id="daily-title" className="font-medium text-fg">Daily update</h2>
        <p className="text-caption text-fg-2">Applies tenure anniversaries and dated changes every night, so stored history stays complete.</p>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-caption">
          {!last ? <span className="text-fg-muted">Hasn&apos;t run yet.</span> : (
            <>
              {ok ? <CircleCheck aria-hidden className="size-4 text-success" /> : <CircleAlert aria-hidden className="size-4 text-danger" />}
              <span className={ok ? 'text-fg-2' : 'text-danger'}>
                {ok ? `Last ran ${ranToday ? 'today' : `for ${formatDate(last.toDate)}`}` : 'The last run failed'}
                {' '}(<span className="font-mono">{formatDate(last.fromDate)} → {formatDate(last.toDate)}</span>)
                {ok && `: ${plural(last.employeesSynced, 'person', 'people')} updated.`}
                {!ok && last.error && `: ${last.error}`}
              </span>
            </>
          )}
        </p>
      </div>
      <Button type="button" variant="secondary" onClick={run} disabled={busy}>{busy ? 'Running…' : 'Run now'}</Button>
    </section>
  )
}

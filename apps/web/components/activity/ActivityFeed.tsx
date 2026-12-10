import { formatDate } from '@/lib/format'
import type { ActivityItem } from '@/lib/types'
import { ActivityRow } from './ActivityRow'
import { TOUR_TARGETS } from '@/lib/tour/targets'

/** The feed grouped by day (UTC), newest first: one card per day, items as divided rows. */
export function ActivityFeed({ entries, today }: { entries: ActivityItem[]; today: string }) {
  const days = new Map<string, ActivityItem[]>()
  for (const e of entries) days.set(e.at.slice(0, 10), [...(days.get(e.at.slice(0, 10)) ?? []), e])
  return (
    <div className="space-y-6" data-tour={TOUR_TARGETS.activityFeed}>
      {[...days.entries()].map(([day, items]) => (
        <section key={day} aria-labelledby={`day-${day}`}>
          <h2 id={`day-${day}`} className="mb-2 text-micro text-fg-muted">{day === today ? `Today · ${formatDate(day)}` : formatDate(day)}</h2>
          <ol className="rounded-xl border bg-surface-1 px-2 py-2 [&>li+li]:before:absolute [&>li+li]:before:inset-x-3 [&>li+li]:before:top-0 [&>li+li]:before:h-px [&>li+li]:before:bg-subtle">{items.map((e) => <ActivityRow key={e.changeId} item={e} />)}</ol>
        </section>
      ))}
    </div>
  )
}

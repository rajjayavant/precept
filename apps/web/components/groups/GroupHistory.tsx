import { ChangeTimeline, type TimelineItem } from '@/components/history/ChangeTimeline'
import { formatDate } from '@/lib/format'
import type { GroupDetail } from '@/lib/types'

/** Definition versions and hand-pick changes, newest first, by the date they take effect. */
export function GroupHistory({ detail }: { detail: GroupDetail }) {
  const items: (TimelineItem & { sort: string })[] = [
    ...detail.history.map((g, i, all) => ({
      key: `rec-${g.validFrom}`, sort: g.validFrom, date: g.validFrom,
      title: i === all.length - 1 ? `Group created as “${g.name}”` : `Definition changed${g.name !== all[i + 1]?.name ? ` (renamed to “${g.name}”)` : ''}`,
      detail: g.conditionText ? `Members: ${g.conditionText}` : 'Members: hand-picked only',
    })),
    ...detail.picks.flatMap((p) => {
      const verb = p.mode === 'include' ? 'picked into the group' : 'kept out of the group'
      const start = { key: `pick-${p.employeeId}-${p.validFrom}`, sort: p.validFrom, date: p.validFrom, title: `${p.name} ${verb}` }
      if (p.validTo === null) return [start]
      return [start, { key: `unpick-${p.employeeId}-${p.validTo}`, sort: p.validTo, date: p.validTo, title: `${p.name} no longer ${verb}` }]
    }),
  ].sort((a, b) => (a.sort < b.sort ? 1 : a.sort > b.sort ? -1 : 0))
  return (
    <section aria-labelledby="group-history-title" className="rounded-xl border bg-surface-1 p-4 sm:p-5">
      <h2 id="group-history-title" className="mb-3 text-section">History</h2>
      <ChangeTimeline items={items.map((i) => ({ ...i, date: formatDate(i.date) }))} />
    </section>
  )
}

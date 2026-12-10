import Link from 'next/link'
import { ChangeTimeline, type TimelineItem } from '@/components/history/ChangeTimeline'
import { changesBy, pickChange } from '@/lib/change-links'
import { formatDate } from '@/lib/format'
import type { ActivityItem, GroupDetail } from '@/lib/types'

const link = (changeId: string | undefined, what: string) => changeId
  ? <Link className="text-blue underline decoration-blue/50 hover:decoration-blue" href={`/activity/${changeId}`}>View the change<span className="sr-only">: {what}</span></Link>
  : undefined

/** Definition versions and hand-pick changes, newest first, by the date they take effect. */
export function GroupHistory({ detail, records = [], picks = [] }: { detail: GroupDetail; records?: ActivityItem[]; picks?: ActivityItem[] }) {
  const recordChange = changesBy(records, 'validFrom')
  const items: (TimelineItem & { sort: string })[] = [
    ...detail.history.map((g, i, all) => ({
      key: `rec-${g.validFrom}`, sort: g.validFrom, date: g.validFrom,
      title: i === all.length - 1 ? `Group created as “${g.name}”` : `Definition changed${g.name !== all[i + 1]?.name ? ` (renamed to “${g.name}”)` : ''}`,
      detail: g.conditionText ? `Members: ${g.conditionText}` : 'Members: hand-picked only',
      link: link(recordChange[g.validFrom], `definition from ${g.validFrom}`),
    })),
    ...detail.picks.flatMap((p) => {
      const verb = p.mode === 'include' ? 'picked into the group' : 'kept out of the group'
      const start = { key: `pick-${p.employeeId}-${p.validFrom}`, sort: p.validFrom, date: p.validFrom, title: `${p.name} ${verb}`,
        link: link(pickChange(picks, p.employeeId, p.validFrom), `${p.name} from ${p.validFrom}`) }
      if (p.validTo === null) return [start]
      return [start, { key: `unpick-${p.employeeId}-${p.validTo}`, sort: p.validTo, date: p.validTo, title: `${p.name} no longer ${verb}`,
        link: link(pickChange(picks, p.employeeId, p.validTo), `${p.name} until ${p.validTo}`) }]
    }),
  ].sort((a, b) => (a.sort < b.sort ? 1 : a.sort > b.sort ? -1 : 0))
  return (
    <section aria-labelledby="group-history-title" className="rounded-xl border bg-surface-1 p-5 lg:p-6">
      <h2 id="group-history-title" className="mb-3 text-section">History</h2>
      <ChangeTimeline items={items.map((i) => ({ ...i, date: formatDate(i.date) }))} />
    </section>
  )
}

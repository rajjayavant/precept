import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { Avatar } from '@/components/employees/Avatar'
import { effectLabel, timeOf } from '@/lib/activity'
import type { ActivityItem } from '@/lib/types'

/** One feed item: who, what (a sentence), when, and how many policy changes it caused. */
export function ActivityRow({ item }: { item: ActivityItem }) {
  return (
    <li className="group relative flex gap-3 rounded-md px-3 py-3 transition-colors duration-120 hover:bg-surface-2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-blue">
      <Avatar name={item.actorName.replace(/\s*\(.*\)$/, '')} />
      <div className="min-w-0 flex-1">
        <p className="text-fg">
          <Link href={`/activity/${item.changeId}`} className="after:absolute after:inset-0 after:rounded-md focus-visible:outline-none! focus-visible:shadow-none!">
            {item.sentence}
          </Link>
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted">
          <span className="font-mono">{timeOf(item.at)}</span>
          {item.effectCount > 0 && <span>{effectLabel(item)}</span>}
          {item.note && !/^Effective \d/.test(item.note) && item.kind !== 'import' && <span className="truncate">{item.note}</span>}
        </p>
      </div>
      <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-fg-muted" />
    </li>
  )
}

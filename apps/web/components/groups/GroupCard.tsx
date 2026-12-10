import { ChevronRight, Users } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { GROUP_MODE_LABEL, plural } from '@/lib/format'
import type { GroupView } from '@/lib/types'

/** One group in the list: the whole card is a link. */
export function GroupCard({ group, dateQuery }: { group: GroupView; dateQuery: string }) {
  return (
    <li className="group/card relative rounded-xl border bg-surface-1 p-5 lg:p-6 transition-colors duration-[120ms] hover:bg-surface-2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-blue">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[16px] leading-6 font-medium">
          <Link href={`/groups/${group.groupId}${dateQuery}`} className="text-fg outline-none! after:absolute after:inset-0 after:rounded-xl">{group.name}</Link>
        </h2>
        <ChevronRight aria-hidden className="mt-1 size-4 shrink-0 text-fg-muted" />
      </div>
      {group.description && <p className="mt-1 text-caption text-fg-2">{group.description}</p>}
      <p className="mt-2 text-caption text-fg-muted">{group.conditionText}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge variant="outline">{GROUP_MODE_LABEL[group.mode]}</Badge>
        <span className="inline-flex items-center gap-1.5 text-caption text-fg-2">
          <Users aria-hidden className="size-3.5" /><span className="font-mono">{group.memberCount}</span> {group.memberCount === 1 ? 'member' : 'members'}
        </span>
        <span className="text-caption text-fg-muted">· Used by {plural(group.usedBy, 'rule')}</span>
      </div>
    </li>
  )
}

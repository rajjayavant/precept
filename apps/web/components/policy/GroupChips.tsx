'use client'
import type { ResolveResult } from '@hr/core'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Groups as chips. "picked" / "by rule" is in the visible text, the accessible name and the tooltip. */
export function GroupChips({ groups }: { groups: ResolveResult['groups'] }) {
  if (groups.length === 0) return <p className="text-caption text-fg-muted">Not in any group.</p>
  return (
    <ul className="flex flex-wrap gap-2">
      {groups.map((g) => {
        const how = g.via === 'picked' ? 'picked' : 'by rule'
        const tip = g.via === 'picked' ? 'Hand-picked into this group' : "Matches the group's rule"
        return (
          <li key={g.groupId}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} aria-label={`${g.name}, ${how}`} className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-control/60 bg-surface-2 px-3 text-caption">
                  <span className="text-fg">{g.name}</span>
                  <span aria-hidden className="text-fg-muted">· {how}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent>{tip}</TooltipContent>
            </Tooltip>
          </li>
        )
      })}
    </ul>
  )
}

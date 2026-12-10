import type { RuleCheck } from '@hr/core'
import { Ban, Check, CircleSlash, Clock, TrendingDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { outcomeText } from './outcome'
import { RuleCheckRow } from './RuleCheckRow'

const ICON = { won: Check, outranked: TrendingDown, blocked: Ban, blocking: Ban, no_match: CircleSlash, not_in_effect: Clock } as const

export function RuleCheckCard({ check, all, className }: { check: RuleCheck; all: RuleCheck[]; className?: string }) {
  const Icon = ICON[check.outcome]
  const strong = check.outcome === 'won' || check.outcome === 'blocking'
  return (
    <div className={cn('rounded-xl bg-surface-2 p-4', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-fg">{check.ruleName}</span>
        {check.isOverride && <Badge variant="red">Manual override</Badge>}
        {check.effect === 'exclude' && <Badge variant="destructive">Exclusion</Badge>}
      </div>
      <p className={cn('mt-1 flex items-center gap-1.5 text-caption', strong ? 'text-fg' : 'text-fg-2')}>
        <Icon aria-hidden className={cn('size-3.5', check.outcome === 'won' ? 'text-success' : check.outcome === 'blocking' ? 'text-danger' : 'text-fg-muted')} />
        {outcomeText(check, all)}
        <span className="ml-auto font-mono text-[12px] text-fg-muted">v{check.version} · priority {check.priority}</span>
      </p>
      {check.checks.length > 0 && <ul className="mt-2 border-t border-subtle pt-2">{check.checks.map((c, i) => <RuleCheckRow key={i} check={c} />)}</ul>}
    </div>
  )
}

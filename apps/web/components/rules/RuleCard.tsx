import { ArrowRight, Ban } from 'lucide-react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { Keycap } from '@/components/brand/Keycap'
import { ConditionChips } from '@/components/policy/ConditionChips'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import type { RuleView } from '@/lib/types'

/** One rule as a borderless row (rows are divided inside the category card): priority keycap, name → policy, condition chips, dates, status, match count. */
export function RuleCard({ rule, showVersion, context, actions }: {
  rule: RuleView; showVersion?: boolean
  /** A micro label above the name, e.g. the category in the drafts list. */
  context?: string
  /** Buttons under the details (the drafts list: edit, activate, discard). */
  actions?: ReactNode
}) {
  const upcoming = rule.status === 'active' && !rule.inEffect && rule.validTo === null
  return (
    <li className="group/row flex gap-3 rounded-md px-3 py-3 transition-colors duration-[120ms] hover:bg-surface-2">
      <span className="pt-0.5"><span className="sr-only">Priority </span><Keycap className="h-6 min-w-7 text-[13px]">{rule.priority}</Keycap></span>
      <div className="min-w-0 flex-1 space-y-2">
        {context && <p className="text-micro text-fg-muted">{context}</p>}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={`/rules/${rule.ruleKey}`} className="font-medium text-fg hover:underline">{rule.name}</Link>
          {rule.effect === 'exclude' ? <Ban aria-hidden className="size-3.5 text-danger" /> : <ArrowRight aria-hidden className="size-3.5 text-fg-muted" />}
          <span className="text-fg-2"><span className="sr-only">{rule.effect === 'exclude' ? 'blocks' : 'gives'} </span>{rule.policyName}</span>
          {rule.effect === 'exclude' && <Badge variant="destructive">Exclusion</Badge>}
          {rule.status === 'draft' && <Badge variant="warn">Draft</Badge>}
          {upcoming && <Badge variant="outline">Upcoming</Badge>}
          {showVersion && <Badge variant="outline">Version {rule.version}</Badge>}
        </div>
        <ConditionChips text={rule.conditionText} />
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-fg-muted">
          <span><span className="font-mono">{formatDate(rule.validFrom)}</span> → <span className="font-mono">{rule.validTo ? formatDate(rule.validTo) : 'ongoing'}</span></span>
          <span><span className="font-mono text-fg-2">{rule.matchCount}</span> {rule.matchCount === 1 ? 'person matches' : 'people match'} {rule.status === 'draft' ? '(if activated)' : 'today'}</span>
        </p>
        {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
      </div>
    </li>
  )
}

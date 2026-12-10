import Link from 'next/link'
import { ConditionChips } from '@/components/policy/ConditionChips'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import type { RuleVersionView } from '@/lib/types'
import { whatChanged } from './what-changed'

/** Every version, newest first: condition, priority, dates, who saved it, and what changed. */
/** changes: version → the change that saved it. */
export function VersionTimeline({ versions, changes = {} }: { versions: RuleVersionView[]; changes?: Record<string, string> }) {
  const byVersion = [...versions].sort((a, b) => a.version - b.version)
  return (
    <ol className="relative space-y-3 border-l pl-5">
      {versions.map((v) => {
        const prev = byVersion.filter((x) => x.version < v.version && x.status === 'active').at(-1)
        return (
          <li key={v.ruleId} className="relative rounded-xl border bg-surface-1 p-4">
            <span aria-hidden className="absolute top-5 -left-[26px] size-2.5 rounded-full bg-blue ring-4 ring-canvas" />
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-medium text-fg">Version {v.version}</h3>
              {v.status === 'draft' && <Badge variant="warn">Draft</Badge>}
              {v.inEffect && <Badge variant="success">In effect today</Badge>}
              <span className="text-caption text-fg-muted">Priority <span className="font-mono text-fg-2">{v.priority}</span></span>
            </div>
            <p className="mt-1 text-caption text-fg-2">{whatChanged(prev, v)}</p>
            <div className="mt-2"><ConditionChips text={v.conditionText} /></div>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption text-fg-muted">
              <span><span className="font-mono">{formatDate(v.validFrom)}</span> → <span className="font-mono">{v.validTo ? formatDate(v.validTo) : 'ongoing'}</span></span>
              <span>Saved by {v.createdByName} on <span className="font-mono">{formatDate(v.createdAt)}</span></span>
              {changes[String(v.version)] && (
                <Link className="text-blue underline decoration-blue/50 hover:decoration-blue" href={`/activity/${changes[String(v.version)]}`}>
                  View the change<span className="sr-only">: version {v.version}</span>
                </Link>
              )}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

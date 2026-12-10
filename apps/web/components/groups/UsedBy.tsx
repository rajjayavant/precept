import { ArrowRight, ScrollText } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import type { GroupDetail } from '@/lib/types'

/** The rules that target this group. */
export function UsedBy({ rules }: { rules: GroupDetail['usedByRules'] }) {
  return (
    <section aria-labelledby="used-by-title" className="rounded-xl border bg-surface-1 p-5 lg:p-6">
      <h2 id="used-by-title" className="text-section">Used by</h2>
      {rules.length === 0 ? (
        <p className="mt-1 text-caption text-fg-muted">No rule targets this group yet. Use &ldquo;Member of a group&rdquo; in a rule&apos;s conditions.</p>
      ) : (
        <ul className="mt-2 divide-y divide-subtle">
          {rules.map((r) => (
            <li key={r.ruleKey} className="flex flex-wrap items-center gap-2 py-2">
              <ScrollText aria-hidden className="size-4 text-fg-muted" />
              <Link href={`/rules/${r.ruleKey}`} className="font-medium text-fg hover:underline">{r.name}</Link>
              <ArrowRight aria-hidden className="size-3.5 text-fg-muted" />
              <span className="text-fg-2"><span className="sr-only">gives </span>{r.policyName}</span>
              {r.status === 'draft' && <Badge variant="warn">Draft</Badge>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

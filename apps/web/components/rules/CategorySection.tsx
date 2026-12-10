import Link from 'next/link'
import { EmptyState } from '@/components/brand/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { RuleCategoryView } from '@/lib/types'
import { RuleCard } from './RuleCard'

/** A category: label, limit badge, default policy, then overrides and rules in priority order. */
export function CategorySection({ category }: { category: RuleCategoryView }) {
  const overrides = category.rules.filter((r) => r.isOverride)
  const rules = category.rules.filter((r) => !r.isOverride)
  const headingId = `cat-${category.categoryKey.replace(/\W/g, '-')}`
  return (
    <section aria-labelledby={headingId} className="rounded-xl border bg-canvas p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={headingId} className="text-section">{category.label}</h2>
        <Badge variant="outline">{category.limit === 'one' ? 'One per employee' : 'Can have many'}</Badge>
        {category.required && <Badge variant="outline">Required</Badge>}
      </div>
      <p className="mt-1 text-caption text-fg-2">
        {category.limit === 'one'
          ? category.defaultPolicy ? <>If no rule matches: <span className="font-medium text-fg">{category.defaultPolicy.name}</span></> : 'If no rule matches: nothing is assigned.'
          : 'Every matching rule adds its policy. Exclusions take it away.'}
      </p>
      {category.rules.length === 0 ? (
        <div className="mt-3">
          <EmptyState title="No rules yet" body={category.defaultPolicy ? `Everyone gets ${category.defaultPolicy.name}.` : 'No one gets a policy here yet.'}
            action={<Button asChild variant="secondary" size="sm"><Link href="/rules/new">Add a rule</Link></Button>} />
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {overrides.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-micro text-red">Overrides</h3>
              <ul className="space-y-2">{overrides.map((r) => <RuleCard key={r.ruleId} rule={r} />)}</ul>
            </div>
          )}
          {rules.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-micro text-fg-muted">Rules</h3>
              <ul className="space-y-2">{rules.map((r) => <RuleCard key={r.ruleId} rule={r} />)}</ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

import { Plus } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { RuleCategoryView } from '@/lib/types'
import { TierList } from './TierList'
import { TOUR_TARGETS } from '@/lib/tour/targets'

/** A category: label, limit badge, default policy, then overrides and rules in priority order. */
export function CategorySection({ category, today, names }: { category: RuleCategoryView; today: string; names: Record<string, string> }) {
  const tier = { categoryKey: category.categoryKey, categoryLabel: category.label, today, names }
  const overrides = category.rules.filter((r) => r.isOverride)
  const rules = category.rules.filter((r) => !r.isOverride)
  const headingId = `cat-${category.categoryKey.replace(/\W/g, '-')}`
  const newRuleHref = `/rules/new?category=${encodeURIComponent(category.categoryKey)}`
  return (
    <section aria-labelledby={headingId} className="rounded-xl border bg-surface-1 p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-2" data-tour={TOUR_TARGETS.rulesCategory}>
        <h2 id={headingId} className="text-section">{category.label}</h2>
        <Badge variant="outline">{category.limit === 'one' ? 'One per employee' : 'Can have many'}</Badge>
        {category.required && <Badge variant="outline">Required</Badge>}
        <Button asChild variant="ghost" size="sm" className="ml-auto">
          <Link href={newRuleHref} aria-label={`Add rule to ${category.label}`}><Plus aria-hidden />Add rule</Link>
        </Button>
      </div>
      <p className="mt-1 text-caption text-fg-2">
        {category.limit === 'one'
          ? category.defaultPolicy ? <>If no rule matches: <span className="font-medium text-fg">{category.defaultPolicy.name}</span></> : 'If no rule matches: nothing is assigned.'
          : 'Every matching rule adds its policy. Exclusions take it away.'}
      </p>
      {category.rules.length === 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-md bg-surface-2 px-4 py-3">
          <p className="mr-auto text-caption text-fg-2"><span className="font-medium text-fg">No rules yet.</span> {category.defaultPolicy ? `Everyone gets ${category.defaultPolicy.name}.` : 'No one gets a policy here yet.'}</p>
          <Button asChild variant="secondary" size="sm"><Link href={newRuleHref}>Add a rule</Link></Button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {overrides.length > 0 && <TierList title="Overrides" tone="text-red" rules={overrides} isOverride {...tier} />}
          {rules.length > 0 && <TierList title="Rules" tone="text-fg-muted" rules={rules} isOverride={false} {...tier} />}
        </div>
      )}
    </section>
  )
}

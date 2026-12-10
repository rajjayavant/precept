import type { ResolvedPolicy, ResolveResult } from '@hr/core'
import { EmptyState } from '@/components/brand/EmptyState'
import { EmptyCategoryCard, PolicyCard } from './PolicyCard'

/** Category cards in category order (the engine already sorts policies that way). */
export function PolicyGrid({ result }: { result: ResolveResult }) {
  if (!result.employed) {
    return <EmptyState title={`${result.name} isn't employed on this date`} body="No policies apply. Pick another date in the as-of picker to see their policies." />
  }
  const byCategory = new Map<string, ResolvedPolicy[]>()
  for (const p of result.policies) byCategory.set(p.categoryLabel, [...(byCategory.get(p.categoryLabel) ?? []), p])
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
      {result.emptyCategories.map((key) => <EmptyCategoryCard key={key} categoryKey={key} />)}
      {[...byCategory].map(([label, policies]) => <PolicyCard key={label} label={label} policies={policies} employeeName={result.name} />)}
    </div>
  )
}

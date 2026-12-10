import type { ResolvedPolicy } from '@hr/core'
import { TriangleAlert } from 'lucide-react'
import { ViaBadge } from './ViaBadge'
import { WhySheet } from './WhySheet'
import { TOUR_TARGETS } from '@/lib/tour/targets'

/** One category: a single policy, or (for "many" categories) every policy as a row of chips. */
export function PolicyCard({ label, policies, employeeName }: { label: string; policies: ResolvedPolicy[]; employeeName: string }) {
  const [first] = policies
  return (
    <section aria-label={label} className="flex flex-col rounded-xl border bg-surface-1 p-5 lg:p-6" data-tour={TOUR_TARGETS.policyCard}>
      <h3 className="text-micro text-fg-muted">{label}</h3>
      {policies.length === 1 && first ? (
        <div className="mt-2 flex flex-1 flex-col gap-3">
          <p className="text-[16px] leading-6 font-medium text-fg">{first.policyName}</p>
          <div className="mt-auto flex items-center justify-between gap-2">
            <ViaBadge via={first.via} />
            <WhySheet policy={first} employeeName={employeeName} />
          </div>
        </div>
      ) : (
        <ul className="mt-2 -mx-3 divide-y divide-subtle">
          {policies.map((p) => (
            <li key={p.policyId} className="flex flex-wrap items-center gap-2 rounded-md py-1.5 pr-1 pl-3 hover:bg-surface-2">
              <span className="min-w-0 flex-1 font-medium text-fg">{p.policyName}</span>
              <ViaBadge via={p.via} />
              <WhySheet policy={p} employeeName={employeeName} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const prettyCategory = (key: string) => {
  const last = key.split('.').at(-1) ?? key
  const words = last.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** A required category with no policy. Status in words plus an icon, not colour alone. */
export function EmptyCategoryCard({ categoryKey }: { categoryKey: string }) {
  const label = prettyCategory(categoryKey)
  return (
    <section aria-label={label} className="rounded-xl border bg-warn/8 p-5 lg:p-6">
      <h3 className="text-micro text-warn">{label}</h3>
      <p className="mt-2 flex items-start gap-2 text-fg">
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />
        <span>No {label.toLowerCase()} policy. Add a rule or a default.</span>
      </p>
    </section>
  )
}

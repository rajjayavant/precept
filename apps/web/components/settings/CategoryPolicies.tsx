import { Badge } from '@/components/ui/badge'
import { plural } from '@/lib/format'
import type { CategoryView } from '@/lib/types'
import { CategoryDialog } from './CategoryDialog'
import { PolicyActiveDialog } from './PolicyActiveDialog'
import { PolicyDialog } from './PolicyDialog'

interface Props { category: CategoryView; categories: CategoryView[]; today: string; names: Record<string, string>; unused: Set<string> }

/** One category: limit, required, default, and its policies with on/off, holders and edit. */
export function CategoryPolicies({ category: c, categories, today, names, unused }: Props) {
  const defaultName = c.policies.find((p) => p.policyId === c.defaultPolicyId)?.name
  return (
    <section id={`category-${c.categoryKey}`} aria-labelledby={`cat-title-${c.categoryKey}`} className="scroll-mt-20 rounded-xl border bg-surface-1 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`cat-title-${c.categoryKey}`} className="flex flex-wrap items-center gap-2 text-section">
            {c.label}
            <Badge variant="outline">{c.limit === 'one' ? 'One per employee' : 'Can have many'}</Badge>
            {c.required && <Badge variant="outline">Required</Badge>}
          </h2>
          <p className="mt-1 text-caption text-fg-2">
            {c.limit === 'many' ? 'Policies stack; there is no default.' : defaultName ? <>If no rule matches: <span className="text-fg">{defaultName}</span></> : <span className="text-warn">No default: people no rule matches get nothing.</span>}
          </p>
        </div>
        {c.limit === 'one' && <CategoryDialog category={c} today={today} names={names} />}
      </div>
      <ul className="mt-3 divide-y rounded-lg border">
        {c.policies.map((p) => (
          <li key={p.policyId} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="flex flex-wrap items-center gap-2 font-medium text-fg">
                {p.name}
                {p.policyId === c.defaultPolicyId && <Badge variant="blue">Default</Badge>}
                {!p.active && <Badge variant="outline">Off</Badge>}
                {p.active && unused.has(p.policyId) && <Badge variant="warn">Not used</Badge>}
              </p>
              {p.description && <p className="text-caption text-fg-2">{p.description}</p>}
              <p className="text-caption text-fg-muted">Held by <span className="font-mono">{p.assignees}</span> {p.assignees === 1 ? 'person' : 'people'} today{Object.keys(p.settings).length > 0 && <> · {plural(Object.keys(p.settings).length, 'setting')}</>}</p>
            </div>
            <div className="flex gap-1">
              <PolicyDialog categories={categories} existing={p} />
              <PolicyActiveDialog policy={p} isDefault={p.policyId === c.defaultPolicyId} today={today} names={names} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

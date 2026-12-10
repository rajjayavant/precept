'use client'
import type { AssignmentDiff } from '@hr/core'
import { ArrowUpDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { DiffList } from '@/components/diff/DiffList'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { LiveStatus } from '@/components/form/ErrorSummary'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { savedToast } from '@/lib/saved'
import type { RuleView } from '@/lib/types'
import { ReorderList } from './ReorderList'
import { RuleCard } from './RuleCard'
import { TourGuard } from '@/components/tour/TourGuard'

interface Props { title: string; tone: string; rules: RuleView[]; categoryKey: string; categoryLabel: string; isOverride: boolean; today: string; names: Record<string, string> }

/** One tier (overrides or rules) of a category, with a Reorder mode: move buttons, effective date, an optional preview, save. */
export function TierList({ title, tone, rules, categoryKey, categoryLabel, isOverride, today, names }: Props) {
  const router = useRouter()
  const live = rules.filter((r) => r.status === 'active' && r.inEffect)
  const [order, setOrder] = useState<RuleView[] | null>(null)
  const [from, setFrom] = useState(today)
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [status, setStatus] = useState<{ message: string; errors: string[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const id = `${categoryKey}-${isOverride ? 'overrides' : 'rules'}`.replace(/\W/g, '-')
  const change = () => ({ categoryKey, isOverride, order: (order ?? []).map((r) => r.ruleKey), effectiveFrom: from })
  const cancel = () => { setOrder(null); setDiffs(null); setStatus(null) }
  const move = (a: number, b: number) => {
    if (!order) return
    const next = [...order]; const [item] = next.splice(a, 1); if (item) next.splice(b, 0, item)
    setOrder(next); setDiffs(null)
    setStatus({ message: `${item?.name} moved to position ${b + 1} of ${next.length}.`, errors: [] })
  }
  async function run(fn: () => Promise<void>) {
    if (!isIsoDate(from)) { setStatus({ message: 'Enter the date the new order starts (YYYY-MM-DD).', errors: ['Enter a date.'] }); return }
    setBusy(true)
    try { await fn() } catch (e) { setStatus({ message: errorMessage(e), errors: [errorMessage(e)] }) } finally { setBusy(false) }
  }
  const preview = () => run(async () => {
    const d = await api.preview({ type: 'rules_reordered', ...change() })
    setDiffs(d); setStatus({ message: `Preview ready: ${d.length} ${d.length === 1 ? 'person' : 'people'} affected.`, errors: [] })
  })
  const save = () => run(async () => { const r = await api.reorderRules(change()); savedToast(r, 'New order saved'); cancel(); router.refresh() })

  return (
    <div>
      <div className="mb-1.5 flex min-h-8 items-center justify-between gap-2">
        <h3 id={`${id}-title`} className={`text-micro ${tone}`}>{title}</h3>
        {!order && live.length >= 2 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setOrder(live)} aria-label={`Reorder ${categoryLabel} ${title.toLowerCase()}`}>
            <ArrowUpDown aria-hidden />Reorder
          </Button>
        )}
      </div>
      {!order ? <ul className="-mx-3 divide-y divide-subtle">{rules.map((r) => <RuleCard key={r.ruleId} rule={r} />)}</ul> : (
        <div className="space-y-3">
          <ReorderList rules={order} onMove={move} />
          {rules.length > live.length && <p className="text-caption text-fg-muted">Drafts and rules that haven&apos;t started keep their priority.</p>}
          <LiveStatus message={status?.message} errors={status?.errors.filter((e) => e !== status.message)} />
          {diffs && <section aria-label="Preview of the new order" className="rounded-md bg-surface-2 p-4"><DiffList diffs={diffs} names={names} headingLevel={4} /></section>}
          <div className="sticky bottom-0 z-20 -mx-5 flex flex-wrap items-end gap-2 border-t border-subtle bg-surface-1/90 px-5 py-3 backdrop-blur-[16px] lg:-mx-6 lg:px-6">
            <div className="mr-auto flex flex-col gap-1">
              <label htmlFor={`${id}-from`} className="text-caption font-medium text-fg-2">Priority changes from</label>
              <DateInput id={`${id}-from`} value={from} onChange={(v) => { setFrom(v); setDiffs(null) }} className="w-[12.5rem]" />
            </div>
            <Button type="button" variant="ghost" onClick={cancel} disabled={busy}>Cancel</Button>
            <Button type="button" variant="ghost" onClick={preview} disabled={busy}>Preview impact</Button>
            <TourGuard><Button type="button" onClick={save} disabled={busy}>Save order</Button></TourGuard>
          </div>
        </div>
      )}
    </div>
  )
}

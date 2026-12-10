'use client'
import type { AssignmentDiff, Rule } from '@hr/core'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { DiffList } from '@/components/diff/DiffList'
import { ActionBar } from '@/components/form/ActionBar'
import { LiveStatus } from '@/components/form/ErrorSummary'
import { Button } from '@/components/ui/button'
import { TourGuard } from '@/components/tour/TourGuard'
import { api } from '@/lib/api'
import { errorMessage, fieldErrors } from '@/lib/errors'
import { savedMessage } from '@/lib/saved'
import { lowestFreePriority } from '@/lib/priority'
import type { CategoryView, RuleCategoryView, RuleInput, RuleVersionView } from '@/lib/types'
import { fromCondition, newAttributeRow, toCondition, type Meta } from './model'
import { RuleWho, type WhoState } from './RuleWho'
import { WhatSection } from './WhatSection'
import { WhenSection, type WhenValues } from './WhenSection'

const FIELDS = ['name', 'policyId', 'priority', 'validFrom', 'validTo', 'effect']

interface Props {
  today: string; categories: CategoryView[]; meta: Meta
  /** Existing rules by category, to suggest a free priority. */
  rules: RuleCategoryView[]
  /** Category to start with (from ?category= on the rules page). */
  initialCategory?: string
  /** The version being edited (the current one, or the open draft). */
  existing?: RuleVersionView
}

function initialWho(r?: RuleVersionView): WhoState {
  if (!r) return { mode: 'all', rows: [newAttributeRow()], keptText: null }
  const flat = fromCondition(r.condition)
  return flat ? { ...flat, keptText: null } : { mode: 'all', rows: [], keptText: r.conditionText }
}

/** New rule, or a new version of an existing one. Preview impact (as a draft), then save. */
export function RuleBuilder({ today, categories, meta, rules, initialCategory, existing }: Props) {
  const router = useRouter()
  const startCategory = existing
    ? categories.find((c) => c.policies.some((p) => p.policyId === existing.policyId))
    : categories.find((c) => c.categoryKey === initialCategory) ?? categories[0]
  const [categoryKey, setCategoryKey] = useState(startCategory?.categoryKey ?? '')
  const category = categories.find((c) => c.categoryKey === categoryKey)
  const [policyId, setPolicyId] = useState(existing?.policyId ?? category?.policies[0]?.policyId ?? '')
  const [effect, setEffect] = useState<Rule['effect']>(existing?.effect ?? 'include')
  const freePriority = (key: string, isOverride: boolean) => String(lowestFreePriority(rules, key, isOverride, existing?.ruleKey))
  const isDraft = existing?.status === 'draft'
  const [when, setWhen] = useState<WhenValues>({
    name: existing?.name ?? '', priority: existing ? String(existing.priority) : freePriority(startCategory?.categoryKey ?? '', false),
    validFrom: isDraft && existing.validFrom > today ? existing.validFrom : today, validTo: existing?.validTo ?? '', isOverride: existing?.isOverride ?? false,
  })
  // A new rule follows the suggested priority until someone types their own.
  const [priorityTyped, setPriorityTyped] = useState(!!existing)
  const [who, setWho] = useState(initialWho(existing))
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const touch = () => setDiffs(null)

  const condition = () => (who.keptText !== null && existing ? existing.condition : toCondition(who.mode, who.rows, meta))
  const input = (s: Rule['status']): RuleInput => ({
    ruleKey: existing?.ruleKey, name: when.name.trim(), policyId, condition: condition(), effect,
    priority: Number(when.priority), isOverride: when.isOverride, validFrom: when.validFrom, validTo: when.validTo || null, status: s,
  })
  const check = () => {
    const errs: Record<string, string> = {}
    if (!when.name.trim()) errs.name = 'Give the rule a name.'
    if (!/^-?\d+$/.test(when.priority.trim())) errs.priority = 'Enter a whole number.'
    if (!policyId) errs.policyId = 'Choose a policy.'
    setErrors(errs); setStatus(Object.keys(errs).length ? 'Fix the highlighted fields first.' : null)
    return Object.keys(errs).length === 0
  }
  async function run(fn: () => Promise<void>) {
    if (!check()) return
    setBusy(true)
    try { await fn() } catch (e) {
      const mapped: Record<string, string> = {}
      for (const [k, v] of Object.entries(fieldErrors(e))) mapped[FIELDS.includes(k) ? k : 'condition'] = v
      setErrors(mapped); setStatus(errorMessage(e))
    } finally { setBusy(false) }
  }
  const preview = () => run(async () => {
    const version = (existing?.version ?? 0) + 1
    const d = await api.preview({ type: 'rule_saved', rule: { ...input('draft'), ruleKey: existing?.ruleKey ?? 'preview_new_rule', ruleId: 'rule_preview', version, createdBy: 'usr_hr', createdAt: `${today}T00:00:00.000Z` } })
    setDiffs(d); setStatus(`Preview ready: ${d.length} ${d.length === 1 ? 'person' : 'people'} would be affected.`)
  })
  const save = (s: Rule['status']) => run(async () => {
    const r = await api.saveRule(input(s))
    const msg = s === 'draft' ? 'Draft saved. Nothing changes until you activate it' : savedMessage(r, existing ? 'New version saved' : 'Rule activated')
    toast.success(msg)
    router.push(`/rules/${r.change.objectId}`)
    router.refresh()
  })
  const names = Object.fromEntries([...meta.people.map((p) => [p.employeeId, p.name]), ...meta.groups.map((g) => [g.groupId, g.name])])

  return (
    <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); save('active') }}>
      <WhatSection categories={categories} categoryKey={categoryKey} policyId={policyId} effect={effect} errors={errors}
        onCategory={(k) => {
          const c = categories.find((x) => x.categoryKey === k)
          setCategoryKey(k); setPolicyId(c?.policies.find((p) => p.active)?.policyId ?? ''); if (c?.limit === 'one') setEffect('include')
          if (!priorityTyped) setWhen({ ...when, priority: freePriority(k, when.isOverride) })
          touch()
        }}
        onPolicy={(p) => { setPolicyId(p); touch() }} onEffect={(e) => { setEffect(e); touch() }} />
      <RuleWho value={who} onChange={(v) => { setWho(v); touch() }} meta={meta} error={errors.condition} />
      <WhenSection v={when} errors={errors} editing={!!existing && !isDraft} onChange={(p) => {
        const next = { ...when, ...p }
        if (p.priority !== undefined) setPriorityTyped(true)
        else if (p.isOverride !== undefined && !priorityTyped) next.priority = freePriority(categoryKey, next.isOverride)
        setWhen(next); touch()
      }} />
      <LiveStatus message={status} errors={Object.values(errors)} />
      {diffs && (
        <section aria-labelledby="impact-title" className="rounded-xl border bg-surface-1 p-5 lg:p-6">
          <h2 id="impact-title" className="mb-3 text-section">Who would be affected</h2>
          <DiffList diffs={diffs} names={names} />
        </section>
      )}
      <ActionBar note={category ? `${category.label} · ${category.limit === 'one' ? 'one per employee' : 'can have many'}` : undefined}>
        <Button type="button" variant="ghost" disabled={busy} onClick={preview}>Preview impact</Button>
        <TourGuard><Button type="button" variant="ghost" disabled={busy} onClick={() => save('draft')}>Save as draft</Button></TourGuard>
        <TourGuard><Button type="submit" disabled={busy}>{existing && !isDraft ? 'Save new version' : 'Activate rule'}</Button></TourGuard>
      </ActionBar>
    </form>
  )
}

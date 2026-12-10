'use client'
import type { AssignmentDiff, Rule } from '@hr/core'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { DiffList } from '@/components/diff/DiffList'
import { ActionBar } from '@/components/form/ActionBar'
import { LiveStatus } from '@/components/form/ErrorSummary'
import { ConditionBuilder } from '@/components/rules/builder/ConditionBuilder'
import { newAttributeRow, toCondition, type Meta, type Row } from '@/components/rules/builder/model'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { errorMessage, fieldErrors } from '@/lib/errors'
import { slug } from '@/lib/format'
import type { CategoryView } from '@/lib/types'
import { WhatSection } from './what'
import { WhenSection, type WhenValues } from './when'

const FIELDS = ['name', 'policyId', 'priority', 'validFrom', 'validTo', 'effect']
type RuleInput = Omit<Rule, 'ruleId' | 'version' | 'createdAt' | 'createdBy'>

export function RuleBuilder({ today, categories, meta }: { today: string; categories: CategoryView[]; meta: Meta }) {
  const router = useRouter()
  const [categoryKey, setCategoryKey] = useState(categories[0]?.categoryKey ?? '')
  const category = categories.find((c) => c.categoryKey === categoryKey)
  const [policyId, setPolicyId] = useState(category?.policies[0]?.policyId ?? '')
  const [effect, setEffect] = useState<Rule['effect']>('include')
  const [when, setWhen] = useState<WhenValues>({ name: '', priority: '50', validFrom: today, validTo: '', isOverride: false })
  const [mode, setMode] = useState<'all' | 'any'>('all')
  const [rows, setRows] = useState<Row[]>([newAttributeRow()])
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const touch = () => { setDiffs(null); setSaved(false) }

  const input = (status: Rule['status']): RuleInput => ({
    ruleKey: slug(when.name), name: when.name.trim(), policyId, condition: toCondition(mode, rows, meta), effect,
    priority: Number(when.priority), isOverride: when.isOverride, validFrom: when.validFrom, validTo: when.validTo || null, status,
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
      const raw = fieldErrors(e)
      const mapped: Record<string, string> = {}
      for (const [k, v] of Object.entries(raw)) mapped[FIELDS.includes(k) ? k : 'condition'] = v
      setErrors(mapped); setStatus(errorMessage(e))
    } finally { setBusy(false) }
  }
  const preview = () => run(async () => {
    const d = await api.preview({ type: 'rule_saved', rule: { ...input('draft'), ruleId: `preview_${slug(when.name)}`, version: 1, createdBy: 'usr_hr', createdAt: `${today}T00:00:00.000Z` } })
    setDiffs(d); setStatus(`Preview ready: ${d.length} ${d.length === 1 ? 'person' : 'people'} would be affected.`)
  })
  const save = (s: Rule['status']) => run(async () => {
    const r = await api.saveRule(input(s))
    const n = r.writes.opened.length + r.writes.closed.length + r.writes.removed.length
    const msg = s === 'draft' ? 'Draft saved. Nothing is assigned until you activate it' : `Rule activated. ${n} policy ${n === 1 ? 'change' : 'changes'} recorded`
    setDiffs(r.diffs); setSaved(true); setStatus(msg)
    toast.success(msg, { action: { label: 'View', onClick: () => router.push(`/rules/${r.change.objectId}`) } })
    router.refresh()
  })

  return (
    <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); save('active') }}>
      <WhatSection categories={categories} categoryKey={categoryKey} policyId={policyId} effect={effect} errors={errors}
        onCategory={(k) => { const c = categories.find((x) => x.categoryKey === k); setCategoryKey(k); setPolicyId(c?.policies[0]?.policyId ?? ''); if (c?.limit === 'one') setEffect('include'); touch() }}
        onPolicy={(p) => { setPolicyId(p); touch() }} onEffect={(e) => { setEffect(e); touch() }} />
      <section aria-labelledby="who-title" className="rounded-xl border bg-surface-1 p-4 sm:p-5">
        <h2 id="who-title" className="text-section">Who</h2>
        <p className="mt-0.5 mb-4 text-caption text-fg-muted">Describe the people this rule applies to.</p>
        <ConditionBuilder mode={mode} rows={rows} meta={meta} onMode={(m) => { setMode(m); touch() }} onRows={(r) => { setRows(r); touch() }}
          errorId={errors.condition ? 'condition-error' : undefined} />
        {errors.condition && <p id="condition-error" className="mt-2 text-caption text-danger">{errors.condition}</p>}
      </section>
      <WhenSection v={when} errors={errors} onChange={(p) => { setWhen({ ...when, ...p }); touch() }} />
      <LiveStatus message={status} errors={Object.values(errors)} />
      {diffs && (
        <section aria-labelledby="impact-title" className="rounded-xl border bg-surface-1 p-4 sm:p-5">
          <h2 id="impact-title" className="mb-3 text-section">{saved ? 'What changed' : 'Who would be affected'}</h2>
          <DiffList diffs={diffs} names={Object.fromEntries([...meta.people.map((p) => [p.employeeId, p.name]), ...meta.groups.map((g) => [g.groupId, g.name])])} />
        </section>
      )}
      <ActionBar note={category ? `${category.label} · ${category.limit === 'one' ? 'one per employee' : 'can have many'}` : undefined}>
        <Button type="button" variant="ghost" disabled={busy} onClick={preview}>Preview impact</Button>
        <Button type="button" variant="ghost" disabled={busy || saved} onClick={() => save('draft')}>Save as draft</Button>
        <Button type="submit" disabled={busy || saved}>Activate rule</Button>
      </ActionBar>
    </form>
  )
}

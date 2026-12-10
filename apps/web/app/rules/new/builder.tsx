'use client'
import type { AssignmentDiff, Rule } from '@hr/core'
import Link from 'next/link'
import { useState } from 'react'
import { DiffView } from '../../../components/DiffView'
import { ErrorNotice } from '../../../components/ErrorNotice'
import { api } from '../../../lib/api'
import { slug } from '../../../lib/format'
import type { AttributeMeta, CategoryView, GroupView, OperatorMeta, Person, WriteResult } from '../../../lib/types'
import { RowEditor } from './row'
import { toCondition, type Row } from './condition'

interface Props {
  today: string; categories: CategoryView[]; attributes: AttributeMeta[]; operators: OperatorMeta[]; groups: GroupView[]; people: Person[]
}
type RuleInput = Omit<Rule, 'ruleId' | 'version' | 'createdAt' | 'createdBy'>

export function RuleBuilder({ today, categories, attributes, operators, groups, people }: Props) {
  const [categoryKey, setCategoryKey] = useState(categories[0]?.categoryKey ?? '')
  const category = categories.find((c) => c.categoryKey === categoryKey)
  const [policyId, setPolicyId] = useState(category?.policies[0]?.policyId ?? '')
  const [form, setForm] = useState({ name: '', priority: '50', validFrom: today, validTo: '', effect: 'include' as Rule['effect'], isOverride: false })
  const [mode, setMode] = useState<'all' | 'any'>('all')
  const [rows, setRows] = useState<Row[]>([{ kind: 'attribute', attribute: 'department', operator: 'eq', value: '' }])
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [saved, setSaved] = useState<WriteResult | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const touch = () => { setDiffs(null); setSaved(null) }
  const update = (patch: Partial<typeof form>) => { setForm({ ...form, ...patch }); touch() }
  const chooseCategory = (key: string) => {
    const next = categories.find((c) => c.categoryKey === key)
    setCategoryKey(key); setPolicyId(next?.policies[0]?.policyId ?? '')
    if (next?.limit === 'one') setForm({ ...form, effect: 'include' })
    touch()
  }

  const input = (status: Rule['status']): RuleInput => ({
    ruleKey: slug(form.name), name: form.name.trim(), policyId, condition: toCondition(mode, rows, attributes, operators),
    effect: form.effect, priority: Number(form.priority), isOverride: form.isOverride,
    validFrom: form.validFrom, validTo: form.validTo || null, status,
  })
  const ready = form.name.trim() !== '' && policyId !== '' && form.priority.trim() !== '' && form.validFrom !== ''

  async function run<T>(fn: () => Promise<T>, done: (v: T) => void) {
    setBusy(true); setError(null)
    try { done(await fn()) } catch (e) { setError(e) } finally { setBusy(false) }
  }
  const previewImpact = () => run(() => api.preview({ type: 'rule_saved', rule: {
    ...input('draft'), ruleId: `preview_${slug(form.name)}`, version: 1, createdBy: 'usr_hr', createdAt: `${today}T00:00:00.000Z`,
  } }), setDiffs)
  const save = (status: Rule['status']) => run(() => api.saveRule(input(status)), (r) => { setSaved(r); setDiffs(r.diffs) })
  const names = Object.fromEntries([...people.map((p) => [p.employeeId, p.name]), ...groups.map((g) => [g.groupId, g.name])])

  return (
    <div>
      <fieldset>
        <legend>Policy</legend>
        <div className="grid2">
          <label className="field"><span>Category</span>
            <select value={categoryKey} onChange={(e) => chooseCategory(e.target.value)}>
              {categories.map((c) => <option key={c.categoryKey} value={c.categoryKey}>{c.label}</option>)}
            </select>
          </label>
          <label className="field"><span>Policy</span>
            <select value={policyId} onChange={(e) => { setPolicyId(e.target.value); touch() }}>
              {category?.policies.filter((p) => p.active).map((p) => <option key={p.policyId} value={p.policyId}>{p.name}</option>)}
            </select>
          </label>
          <label className="field"><span>This rule</span>
            <select value={form.effect} onChange={(e) => update({ effect: e.target.value === 'exclude' ? 'exclude' : 'include' })}>
              <option value="include">Gives the policy</option>
              {category?.limit === 'many' && <option value="exclude">Takes the policy away (exclusion)</option>}
            </select>
          </label>
        </div>
        <p className="small faint" style={{ marginBottom: 0 }}>
          {category?.limit === 'one' ? 'One per employee: if several rules match, the lowest priority number wins.' : 'Can have many: exclusions beat rules that give the policy.'}
        </p>
      </fieldset>

      <fieldset>
        <legend>Rule</legend>
        <div className="grid2">
          <label className="field"><span>Name</span><input value={form.name} onChange={(e) => update({ name: e.target.value })} placeholder="Engineers get Notion AI" /></label>
          <label className="field"><span>Priority (lower wins)</span><input type="number" value={form.priority} onChange={(e) => update({ priority: e.target.value })} /></label>
          <label className="field"><span>Starts</span><input type="date" value={form.validFrom} onChange={(e) => update({ validFrom: e.target.value })} /></label>
          <label className="field"><span>Ends (optional)</span><input type="date" value={form.validTo} onChange={(e) => update({ validTo: e.target.value })} /></label>
        </div>
        <label className="row small" style={{ marginTop: '.75rem' }}>
          <input type="checkbox" checked={form.isOverride} onChange={(e) => update({ isOverride: e.target.checked })} />
          Manual override: beats every normal rule. Must name specific people.
        </label>
      </fieldset>

      <fieldset>
        <legend>Who it applies to</legend>
        <div className="row" style={{ marginBottom: '.75rem' }}>
          <span className="small muted">People who match</span>
          <select value={mode} onChange={(e) => { setMode(e.target.value === 'any' ? 'any' : 'all'); touch() }}>
            <option value="all">ALL of these</option>
            <option value="any">ANY of these</option>
          </select>
          {rows.length === 0 && <span className="small faint">{mode === 'all' ? 'No conditions: everyone.' : 'No conditions: no one.'}</span>}
        </div>
        {rows.map((r, i) => (
          <RowEditor key={i} row={r} attributes={attributes} operators={operators} groups={groups} people={people}
            onChange={(next) => { setRows(rows.map((x, j) => (j === i ? next : x))); touch() }}
            onRemove={() => { setRows(rows.filter((_, j) => j !== i)); touch() }} />
        ))}
        <div className="row">
          <button className="btn" onClick={() => { setRows([...rows, { kind: 'attribute', attribute: 'department', operator: 'eq', value: '' }]); touch() }}>+ Condition</button>
          <button className="btn" onClick={() => { setRows([...rows, { kind: 'group', groupId: groups[0]?.groupId ?? '' }]); touch() }}>+ Member of group</button>
          <button className="btn" onClick={() => { setRows([...rows, { kind: 'people', employeeIds: [] }]); touch() }}>+ Specific people</button>
        </div>
      </fieldset>

      <ErrorNotice error={error} />
      {saved && (
        <div className="notice ok">
          <strong>{saved.change.note === 'Draft saved.' ? 'Draft saved.' : 'Rule activated.'}</strong>{' '}
          {saved.writes.opened.length + saved.writes.closed.length > 0
            ? `${saved.writes.opened.length} assignments added, ${saved.writes.closed.length} ended.` : 'No assignments changed yet.'}{' '}
          <Link href={`/rules/${saved.change.objectId}`}>View rule</Link>
        </div>
      )}
      <div className="row" style={{ marginBottom: '1rem' }}>
        <button className="btn" disabled={!ready || busy} onClick={previewImpact}>Preview impact</button>
        <button className="btn" disabled={!ready || busy || saved !== null} onClick={() => save('draft')}>Save as draft</button>
        <button className="btn primary" disabled={!ready || busy || saved !== null} onClick={() => save('active')}>Activate</button>
      </div>
      {diffs && (
        <div className="card">
          <h2>{saved ? 'What changed' : 'Who would be affected'}</h2>
          <DiffView diffs={diffs} names={names} />
        </div>
      )}
    </div>
  )
}

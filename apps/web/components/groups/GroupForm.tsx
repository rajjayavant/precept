'use client'
import type { AssignmentDiff, Condition, Group } from '@hr/core'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { DiffList } from '@/components/diff/DiffList'
import { ActionBar } from '@/components/form/ActionBar'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { EmployeeCombobox } from '@/components/form/EmployeeCombobox'
import { LiveStatus } from '@/components/form/ErrorSummary'
import { describedBy, Field, FormSection } from '@/components/form/Field'
import { fromCondition, toCondition, type Meta } from '@/components/rules/builder/model'
import { Button } from '@/components/ui/button'
import { TourGuard } from '@/components/tour/TourGuard'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { errorMessage, fieldErrors } from '@/lib/errors'
import { savedToast } from '@/lib/saved'
import { GroupConditionField, type ConditionState } from './GroupConditionField'

interface Props { meta: Meta; today: string; names: Record<string, string>; existing?: Group & { conditionText: string | null } }

const PREVIEW_ID = 'preview-new-group'

function initialCondition(g: Props['existing']): ConditionState {
  if (!g?.condition) return { enabled: !g, mode: 'all', rows: [], keptText: null }
  const flat = fromCondition(g.condition)
  return flat ? { enabled: true, ...flat, keptText: null } : { enabled: true, mode: 'all', rows: [], keptText: g.conditionText }
}

/** Create a group, or save a new version of one from an effective date. Preview first, then save. */
export function GroupForm({ meta, today, names, existing }: Props) {
  const router = useRouter()
  const [name, setName] = useState(existing?.name ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [cond, setCond] = useState(initialCondition(existing))
  const [picks, setPicks] = useState<string[]>([])
  const [from, setFrom] = useState(today)
  const [diffs, setDiffs] = useState<AssignmentDiff[] | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const touch = () => setDiffs(null)
  const builderMeta = { ...meta, groups: meta.groups.filter((g) => g.groupId !== existing?.groupId) }

  const condition = (): Condition | null => (!cond.enabled ? null : cond.keptText !== null ? existing?.condition ?? null : toCondition(cond.mode, cond.rows, meta))
  const group = (): Omit<Group, 'groupId'> => ({ name: name.trim(), description: description.trim() || null, condition: condition(), validFrom: from, validTo: null })
  const check = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Give the group a name.'
    if (!isIsoDate(from)) e.validFrom = 'Enter a date (YYYY-MM-DD).'
    if (!cond.enabled && !existing && picks.length === 0) e.condition = 'Add a condition or pick at least one person.'
    setErrors(e); setStatus(Object.keys(e).length ? 'Fix the highlighted fields first.' : null)
    return Object.keys(e).length === 0
  }
  async function run(fn: () => Promise<void>) {
    if (!check()) return
    setBusy(true)
    try { await fn() } catch (e) { setErrors(fieldErrors(e)); setStatus(errorMessage(e)) } finally { setBusy(false) }
  }
  const preview = () => run(async () => {
    const d = await api.preview({ type: 'group_saved', group: { ...group(), groupId: existing?.groupId ?? PREVIEW_ID }, include: existing ? [] : picks, exclude: [], actorId: 'usr_hr' })
    setDiffs(d); setStatus(`Preview ready: ${d.length} ${d.length === 1 ? 'person' : 'people'} affected.`)
  })
  const save = () => run(async () => {
    const r = await api.saveGroup({ ...group(), groupId: existing?.groupId }, existing ? {} : { include: picks })
    savedToast(r, existing ? 'Group updated' : 'Group created')
    router.push(`/groups/${r.change.objectId}`)
    router.refresh()
  })

  return (
    <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <FormSection title="About the group">
        <Field id="name" label="Name" error={errors.name}>
          <Input id="name" value={name} onChange={(e) => { setName(e.target.value); touch() }} aria-required aria-invalid={!!errors.name || undefined} aria-describedby={describedBy('name', errors.name)} />
        </Field>
        <Field id="description" label="Description (optional)">
          <Input id="description" value={description} onChange={(e) => { setDescription(e.target.value); touch() }} />
        </Field>
      </FormSection>
      <GroupConditionField value={cond} onChange={(v) => { setCond(v); touch() }} meta={builderMeta} error={errors.condition} />
      <FormSection title={existing ? 'When' : 'Start'} description={existing ? 'The new definition applies from this date. Earlier dates keep the old one.' : undefined}>
        {!existing && (
          <Field id="picks" label="Hand-pick people (optional)">
            <EmployeeCombobox id="picks" labelledBy="picks-label" people={meta.people.filter((p) => p.employed)} value={picks} onChange={(v) => { setPicks(v); touch() }} multiple noneLabel="Nobody yet" />
          </Field>
        )}
        <Field id="validFrom" label={existing ? 'Effective from' : 'Starts'} error={errors.validFrom}>
          <DateInput id="validFrom" value={from} onChange={(v) => { setFrom(v); touch() }} invalid={!!errors.validFrom} describedBy={describedBy('validFrom', errors.validFrom)} />
        </Field>
      </FormSection>
      <LiveStatus message={status} errors={Object.values(errors)} />
      {diffs && (
        <section aria-labelledby="impact-title" className="rounded-xl border bg-surface-1 p-4 sm:p-5">
          <h2 id="impact-title" className="mb-3 text-section">Who would be affected</h2>
          <DiffList diffs={diffs} names={names} />
        </section>
      )}
      <ActionBar>
        <Button type="button" variant="ghost" disabled={busy} onClick={preview}>Preview impact</Button>
        <TourGuard><Button type="submit" disabled={busy || !diffs}>{existing ? 'Save new version' : 'Create group'}</Button></TourGuard>
      </ActionBar>
    </form>
  )
}

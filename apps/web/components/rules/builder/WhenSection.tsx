'use client'
import { DateInput } from '@/components/form/DateInput'
import { describedBy, Field, FormSection } from '@/components/form/Field'
import { Input } from '@/components/ui/input'

export interface WhenValues { name: string; priority: string; validFrom: string; validTo: string; isOverride: boolean }

export function WhenSection({ v, errors, onChange, editing }: { v: WhenValues; errors: Record<string, string>; onChange: (patch: Partial<WhenValues>) => void; editing?: boolean }) {
  const pHint = 'Lower numbers win when several rules match. Filled in with the lowest free number in this category.'
  return (
    <FormSection title="When and priority" description="Name the rule, choose when it applies and how it ranks.">
      <Field id="name" label="Rule name" error={errors.name} hint="For example: Engineers get Notion AI" className="sm:col-span-2">
        <Input id="name" value={v.name} onChange={(e) => onChange({ name: e.target.value })} aria-required aria-invalid={!!errors.name || undefined} aria-describedby={describedBy('name', errors.name, 'hint')} />
      </Field>
      <Field id="priority" label="Priority" hint={pHint} error={errors.priority}>
        <Input id="priority" inputMode="numeric" value={v.priority} onChange={(e) => onChange({ priority: e.target.value })} className="font-mono"
          aria-invalid={!!errors.priority || undefined} aria-describedby={describedBy('priority', errors.priority, pHint)} />
      </Field>
      <div className="flex flex-col justify-end gap-1">
        <label htmlFor="isOverride" className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md text-fg">
          <input id="isOverride" type="checkbox" checked={v.isOverride} onChange={(e) => onChange({ isOverride: e.target.checked })}
            className="size-4.5 accent-[var(--accent-red)]" aria-describedby="isOverride-hint" />
          Manual override
        </label>
        <p id="isOverride-hint" className="text-caption text-fg-muted">Beats every normal rule in this category.</p>
      </div>
      <Field id="validFrom" label={editing ? 'Effective from' : 'Starts'} hint={editing ? 'The new version applies from this date. Earlier dates keep the current one.' : undefined} error={errors.validFrom}>
        <DateInput id="validFrom" value={v.validFrom} onChange={(validFrom) => onChange({ validFrom })} invalid={!!errors.validFrom} describedBy={describedBy('validFrom', errors.validFrom, editing ? 'hint' : undefined)} />
      </Field>
      <Field id="validTo" label="Ends (optional)" hint="Leave empty to keep it running" error={errors.validTo}>
        <DateInput id="validTo" value={v.validTo} optional onChange={(validTo) => onChange({ validTo })} invalid={!!errors.validTo} describedBy={describedBy('validTo', errors.validTo, 'hint')} />
      </Field>
    </FormSection>
  )
}

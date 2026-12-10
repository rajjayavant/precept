'use client'
import type { Rule } from '@hr/core'
import { describedBy, Field, FormSection } from '@/components/form/Field'
import { SelectField } from '@/components/form/SelectField'
import type { CategoryView } from '@/lib/types'

interface Props {
  categories: CategoryView[]; categoryKey: string; policyId: string; effect: Rule['effect']; errors: Record<string, string>
  onCategory: (key: string) => void; onPolicy: (id: string) => void; onEffect: (e: Rule['effect']) => void
}

export function WhatSection({ categories, categoryKey, policyId, effect, errors, onCategory, onPolicy, onEffect }: Props) {
  const category = categories.find((c) => c.categoryKey === categoryKey)
  const effectHint = category?.limit === 'one' ? 'One per employee: rules can only give this policy.' : 'Can have many: an exclusion takes the policy away even if another rule gives it.'
  return (
    <FormSection title="What" description="The policy this rule gives (or takes away).">
      <Field id="category" label="Category">
        <SelectField id="category" value={categoryKey} onChange={onCategory} options={categories.map((c) => ({ value: c.categoryKey, label: c.label }))} />
      </Field>
      <Field id="policyId" label="Policy" error={errors.policyId}>
        <SelectField id="policyId" value={policyId} onChange={onPolicy} describedBy={describedBy('policyId', errors.policyId)} invalid={!!errors.policyId}
          options={(category?.policies ?? []).filter((p) => p.active).map((p) => ({ value: p.policyId, label: p.name }))} />
      </Field>
      <Field id="effect" label="This rule" hint={effectHint} error={errors.effect} className="sm:col-span-2">
        <SelectField id="effect" value={effect} onChange={(v) => onEffect(v === 'exclude' ? 'exclude' : 'include')} describedBy={describedBy('effect', errors.effect, effectHint)}
          options={[{ value: 'include', label: 'Gives the policy' }, ...(category?.limit === 'many' ? [{ value: 'exclude', label: 'Takes the policy away (exclusion)' }] : [])]} />
      </Field>
    </FormSection>
  )
}

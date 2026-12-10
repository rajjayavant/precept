'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PreviewApplyDialog } from '@/components/changes/PreviewApplyDialog'
import { Field } from '@/components/form/Field'
import { SelectField } from '@/components/form/SelectField'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { savedToast } from '@/lib/saved'
import type { CategoryView } from '@/lib/types'

const NONE = 'none'

/** Change a "one per employee" category's default policy and whether it is required. Preview first. */
export function CategoryDialog({ category, today, names }: { category: CategoryView; today: string; names: Record<string, string> }) {
  const router = useRouter()
  const [defaultId, setDefaultId] = useState(category.defaultPolicyId ?? NONE)
  const [required, setRequired] = useState(category.required)
  const defaultPolicyId = defaultId === NONE ? null : defaultId
  const id = `cat-${category.categoryKey.replace(/\W/g, '-')}`
  return (
    <PreviewApplyDialog
      trigger={<Button variant="secondary" size="sm" aria-label={`Change default and required for ${category.label}`}>Change default</Button>}
      title={`${category.label}: default and required`}
      description="The default is given to people no rule matches. Applies from today."
      inputsKey={`${defaultId}|${required}`}
      check={() => (defaultPolicyId === category.defaultPolicyId && required === category.required ? 'Change the default or the required setting first.' : null)}
      onPreview={() => api.preview({ type: 'category_updated', categoryKey: category.categoryKey, defaultPolicyId, required, effectiveFrom: today })}
      onApply={() => api.updateCategory(category.categoryKey, { defaultPolicyId, required })}
      onDone={(r) => { savedToast(r, `${category.label} updated`); router.refresh() }}
      applyLabel="Apply"
      warning={required && !defaultPolicyId ? 'Without a default, people no rule matches will have no policy in this required category.' : undefined}
      names={names}
    >
      <div className="space-y-3">
        <Field id={`${id}-default`} label="Default policy">
          <SelectField id={`${id}-default`} value={defaultId} onChange={setDefaultId}
            options={[{ value: NONE, label: 'No default' }, ...category.policies.filter((p) => p.active).map((p) => ({ value: p.policyId, label: p.name }))]} />
        </Field>
        <label htmlFor={`${id}-required`} className="flex min-h-6 items-center gap-2 text-fg-2">
          <input id={`${id}-required`} type="checkbox" className="size-4.5 accent-[var(--accent-blue)]" checked={required} onChange={(e) => setRequired(e.target.checked)} />
          Every active employee must have one (flag people who don&apos;t)
        </label>
      </div>
    </PreviewApplyDialog>
  )
}

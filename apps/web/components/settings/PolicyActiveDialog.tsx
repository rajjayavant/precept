'use client'
import { useRouter } from 'next/navigation'
import { PreviewApplyDialog } from '@/components/changes/PreviewApplyDialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { savedToast } from '@/lib/saved'
import type { CategoryView } from '@/lib/types'

type P = CategoryView['policies'][number]

/** Turn a policy off (its holders move to the next rule or the default) or back on. Preview first. */
export function PolicyActiveDialog({ policy, isDefault, today, names }: { policy: P; isDefault: boolean; today: string; names: Record<string, string> }) {
  const router = useRouter()
  const turningOff = policy.active
  if (turningOff && isDefault) {
    return <Button variant="secondary" size="sm" disabled title="Choose a different default first">Turn off</Button>
  }
  return (
    <PreviewApplyDialog
      trigger={<Button variant={turningOff ? 'destructive' : 'secondary'} size="sm" aria-label={`${turningOff ? 'Turn off' : 'Turn on'} ${policy.name}`}>{turningOff ? 'Turn off' : 'Turn on'}</Button>}
      title={`${turningOff ? 'Turn off' : 'Turn on'} ${policy.name}`}
      description={turningOff ? 'Rules that give this policy stop working. Its history is kept.' : 'Rules that give this policy start working again.'}
      inputsKey={String(policy.active)}
      onPreview={() => api.preview({ type: 'policy_saved', policy: { policyId: policy.policyId, categoryKey: policy.categoryKey, name: policy.name, description: policy.description, settings: policy.settings, active: !policy.active }, effectiveFrom: today })}
      onApply={() => api.updatePolicy(policy.policyId, { active: !policy.active })}
      onDone={(r) => { savedToast(r, turningOff ? 'Policy turned off' : 'Policy turned on'); router.refresh() }}
      applyLabel={turningOff ? 'Confirm: turn off' : 'Turn on'}
      destructive={turningOff}
      warning={turningOff ? `People who hold ${policy.name} move to the next matching rule or the category default from today.` : undefined}
      names={names}
    >
      <p className="text-caption text-fg-2">Applies from today, <span className="font-mono">{today}</span>.</p>
    </PreviewApplyDialog>
  )
}

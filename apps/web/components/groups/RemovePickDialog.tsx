'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PreviewApplyDialog } from '@/components/changes/PreviewApplyDialog'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { Field } from '@/components/form/Field'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { savedToast } from '@/lib/saved'

interface Props { groupId: string; employeeId: string; name: string; mode: 'include' | 'exclude'; today: string; names: Record<string, string> }

/** End one hand-pick from a date. A picked member may stay if they also match the conditions. */
export function RemovePickDialog({ groupId, employeeId, name, mode, today, names }: Props) {
  const router = useRouter()
  const [from, setFrom] = useState(today)
  const what = mode === 'include' ? 'hand-pick' : 'exclusion'
  return (
    <PreviewApplyDialog
      trigger={<Button variant="ghost" size="sm" aria-label={`Remove ${name}'s ${what}`}>Remove</Button>}
      title={`Remove ${name}'s ${what}`}
      description={mode === 'include'
        ? `${name} leaves the group from this date, unless they match its conditions.`
        : `${name} joins the group from this date if they match its conditions.`}
      inputsKey={from}
      check={() => (isIsoDate(from) ? null : 'Enter the date this takes effect (YYYY-MM-DD).')}
      onPreview={() => api.preview({ type: 'group_picks_changed', groupId, include: [], exclude: [], remove: [employeeId], effectiveFrom: from, actorId: 'usr_hr' })}
      onApply={() => api.changePicks(groupId, { remove: [employeeId], effectiveFrom: from })}
      onDone={(r) => { savedToast(r); router.refresh() }}
      applyLabel="Remove"
      destructive
      names={names}
    >
      <Field id={`remove-from-${employeeId}`} label="From">
        <DateInput id={`remove-from-${employeeId}`} value={from} onChange={setFrom} />
      </Field>
    </PreviewApplyDialog>
  )
}

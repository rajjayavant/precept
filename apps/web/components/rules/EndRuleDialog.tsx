'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PreviewApplyDialog } from '@/components/changes/PreviewApplyDialog'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { Field } from '@/components/form/Field'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { savedToast } from '@/lib/saved'

interface Props { ruleKey: string; ruleName: string; policyName: string; limit: 'one' | 'many'; today: string; names: Record<string, string> }

/** End a rule from a date: preview who loses what, then confirm (destructive). */
export function EndRuleDialog({ ruleKey, ruleName, policyName, limit, today, names }: Props) {
  const router = useRouter()
  const [from, setFrom] = useState(today)
  const warning = limit === 'one'
    ? `People who only have ${policyName} because of this rule will move to the next matching rule or the default from this date.`
    : `People who only have ${policyName} because of this rule will lose it from this date.`
  return (
    <PreviewApplyDialog
      trigger={<Button variant="destructive">End rule</Button>}
      title={`End “${ruleName}”`}
      description="The rule stops applying from the end date. Its history is kept."
      inputsKey={from}
      check={() => (isIsoDate(from) ? null : 'Enter the end date (YYYY-MM-DD).')}
      onPreview={() => api.preview({ type: 'rule_ended', ruleKey, effectiveFrom: from })}
      onApply={() => api.endRule(ruleKey, from)}
      onDone={(r) => { savedToast(r, 'Rule ended'); router.refresh() }}
      applyLabel="Confirm: end rule"
      destructive
      warning={warning}
      names={names}
    >
      <Field id="end-from" label="Stops applying on" hint="People keep the policy until the day before.">
        <DateInput id="end-from" value={from} onChange={setFrom} describedBy="end-from-hint" />
      </Field>
    </PreviewApplyDialog>
  )
}

'use client'
import { UserPlus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PreviewApplyDialog } from '@/components/changes/PreviewApplyDialog'
import { DateInput, isIsoDate } from '@/components/form/DateInput'
import { EmployeeCombobox } from '@/components/form/EmployeeCombobox'
import { Field } from '@/components/form/Field'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { api } from '@/lib/api'
import { savedToast } from '@/lib/saved'
import type { Person } from '@/lib/types'

interface Props { groupId: string; groupName: string; people: Person[]; today: string; names: Record<string, string> }

/** Pick people into (or out of) a group from a date, with a preview of who gains or loses what. */
export function AddPeopleDialog({ groupId, groupName, people, today, names }: Props) {
  const router = useRouter()
  const [ids, setIds] = useState<string[]>([])
  const [mode, setMode] = useState<'include' | 'exclude'>('include')
  const [from, setFrom] = useState(today)
  const body = () => ({ [mode]: ids, effectiveFrom: from })
  return (
    <PreviewApplyDialog
      trigger={<Button variant="secondary"><UserPlus aria-hidden />Add people</Button>}
      title={`Add people to ${groupName}`}
      description="Hand-pick people into the group, or keep them out even if they match its conditions."
      inputsKey={JSON.stringify([ids, mode, from])}
      check={() => (ids.length === 0 ? 'Choose at least one person.' : !isIsoDate(from) ? 'Enter the date this starts (YYYY-MM-DD).' : null)}
      onPreview={() => api.preview({ type: 'group_picks_changed', groupId, include: mode === 'include' ? ids : [], exclude: mode === 'exclude' ? ids : [], remove: [], effectiveFrom: from, actorId: 'usr_hr' })}
      onApply={() => api.changePicks(groupId, body())}
      onDone={(r) => { savedToast(r); setIds([]); router.refresh() }}
      applyLabel={mode === 'include' ? 'Add to group' : 'Exclude from group'}
      names={names}
    >
      <Field id="pick-people" label="People">
        <EmployeeCombobox id="pick-people" labelledBy="pick-people-label" people={people.filter((p) => p.employed)} value={ids} onChange={setIds} multiple noneLabel="Choose people" />
      </Field>
      <div className="flex flex-col gap-1.5">
        <span id="pick-mode-label" className="text-caption font-medium text-fg-2">They should be</span>
        <ToggleGroup type="single" variant="outline" value={mode} onValueChange={(v) => v && setMode(v === 'exclude' ? 'exclude' : 'include')} aria-labelledby="pick-mode-label" className="justify-start">
          <ToggleGroupItem value="include" className="h-8 px-3 data-[state=on]:border-blue data-[state=on]:bg-blue/12 data-[state=on]:text-fg">In the group</ToggleGroupItem>
          <ToggleGroupItem value="exclude" className="h-8 px-3 data-[state=on]:border-blue data-[state=on]:bg-blue/12 data-[state=on]:text-fg">Kept out of the group</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <Field id="pick-from" label="From">
        <DateInput id="pick-from" value={from} onChange={setFrom} />
      </Field>
    </PreviewApplyDialog>
  )
}

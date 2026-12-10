import { Users } from 'lucide-react'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PageTabs } from '@/components/employees/PageTabs'
import { GroupForm } from '@/components/groups/GroupForm'
import { GroupHistory } from '@/components/groups/GroupHistory'
import { MembersPanel } from '@/components/groups/MembersPanel'
import { UsedBy } from '@/components/groups/UsedBy'
import { PageHeader } from '@/components/PageHeader'
import { AsOfDatePicker } from '@/components/shell/AsOfDatePicker'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import { GROUP_MODE_LABEL } from '@/lib/format'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string; tab?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${(await api.group((await params).id)).record.name} · Groups` }
}

const onDate = (p: { validFrom: string; validTo: string | null }, d: string) => p.validFrom <= d && (p.validTo === null || d < p.validTo)

export default async function GroupPage({ params, searchParams }: Props) {
  const { id } = await params
  const { date: asked, tab } = await searchParams
  const [{ today }, detail, members, people, groups, attributes, operators, records, pickLog] = await Promise.all([
    api.health(), api.group(id, asked), api.groupMembers(id, asked), api.people(), api.groups(), api.attributes(), api.operators(),
    api.changes({ objectType: 'group', objectId: id, limit: 200 }), api.changes({ objectType: 'group_pick', objectId: id, limit: 200 }),
  ])
  const date = asked ?? today
  const names = Object.fromEntries([...people.map((p) => [p.employeeId, p.name]), ...groups.map((g) => [g.groupId, g.name])])
  const q = asked ? `date=${asked}&` : ''
  const definition = tab === 'definition'
  return (
    <>
      <PageHeader
        title={detail.record.name}
        description={detail.record.description ?? undefined}
        actions={<span className="flex flex-wrap items-center gap-2"><Badge variant="outline">{GROUP_MODE_LABEL[detail.mode]}</Badge>
          <span className="inline-flex items-center gap-1.5 text-caption text-fg-2"><Users aria-hidden className="size-3.5" /><span className="font-mono">{detail.memberCount}</span> {detail.memberCount === 1 ? 'member' : 'members'}</span></span>}
      />
      <Suspense fallback={null}><AsOfDatePicker today={today} id="as-of-page" className="mb-4 flex items-center gap-2 sm:hidden" /></Suspense>
      <PageTabs label="Group sections" tabs={[
        { href: `/groups/${id}${asked ? `?date=${asked}` : ''}`, label: 'Members', active: !definition },
        { href: `/groups/${id}?${q}tab=definition`, label: 'Definition', active: definition },
      ]} />
      {definition
        ? <GroupForm meta={{ attributes, operators, groups, people }} today={today} names={names} existing={detail.record} />
        : <MembersPanel groupId={id} groupName={detail.record.name} members={members} picksOnDate={detail.picks.filter((p) => onDate(p, date))}
            people={people} date={date} today={today} names={names} />}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <UsedBy rules={detail.usedByRules} />
        <GroupHistory detail={detail} records={records.entries} picks={pickLog.entries} />
      </div>
    </>
  )
}

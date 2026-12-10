import type { Metadata } from 'next'
import { GroupForm } from '@/components/groups/GroupForm'
import { PageHeader } from '@/components/PageHeader'
import { api } from '@/lib/api'

export const metadata: Metadata = { title: 'New group' }

export default async function NewGroupPage() {
  const [{ today }, people, groups, attributes, operators] = await Promise.all([api.health(), api.people(), api.groups(), api.attributes(), api.operators()])
  const names = Object.fromEntries([...people.map((p) => [p.employeeId, p.name]), ...groups.map((g) => [g.groupId, g.name])])
  return (
    <>
      <PageHeader title="New group" description="Name a set of people once, then target it from any rule." />
      <GroupForm meta={{ attributes, operators, groups, people }} today={today} names={names} />
    </>
  )
}

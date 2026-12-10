import type { Metadata } from 'next'
import { PageHeader } from '@/components/PageHeader'
import { api } from '@/lib/api'
import { EditForm } from './form'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const { history } = await api.employee(id)
  return { title: `Edit ${history.at(-1)?.name ?? 'employee'}` }
}

export default async function EditEmployeePage({ params }: Props) {
  const { id } = await params
  const [{ today }, attributes, people, categories] = await Promise.all([api.health(), api.attributes(), api.people(), api.categories()])
  const { record } = await api.employee(id, today)
  const policyNames = Object.fromEntries(categories.flatMap((c) => c.policies.map((p) => [p.policyId, p.name])))
  return (
    <>
      <PageHeader title={`Edit ${record.name}`} description="Changes take effect from the date you choose. Preview to see which policies move before you save." />
      <EditForm record={record} today={today} attributes={attributes} people={people} policyNames={policyNames} />
    </>
  )
}

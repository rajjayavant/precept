import Link from 'next/link'
import { api } from '../../../../lib/api'
import { EditForm } from './form'

export default async function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [{ today }, attributes, people, categories] = await Promise.all([api.health(), api.attributes(), api.people(), api.categories()])
  const { record } = await api.employee(id, today)
  const policyNames = Object.fromEntries(categories.flatMap((c) => c.policies.map((p) => [p.policyId, p.name])))
  return (
    <>
      <p className="small"><Link href={`/employees/${id}`}>← Back to {record.name}</Link></p>
      <h1>Change {record.name}&apos;s details</h1>
      <p className="muted">Changes take effect from the date you choose. Preview first to see which policies move.</p>
      <EditForm record={record} today={today} attributes={attributes} people={people} policyNames={policyNames} />
    </>
  )
}

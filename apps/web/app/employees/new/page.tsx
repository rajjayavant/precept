import type { Metadata } from 'next'
import { PageHeader } from '@/components/PageHeader'
import { api } from '@/lib/api'
import { NewEmployeeForm } from './form'

export const metadata: Metadata = { title: 'Add employee' }

export default async function NewEmployeePage() {
  const [{ today }, attributes, people] = await Promise.all([api.health(), api.attributes(), api.people()])
  return (
    <>
      <PageHeader title="Add employee" description="Fill in their details, preview the policies they will get, then add them." />
      <NewEmployeeForm today={today} attributes={attributes} people={people} />
    </>
  )
}

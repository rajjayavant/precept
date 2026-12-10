import Link from 'next/link'
import { api } from '../../../lib/api'
import { NewEmployeeForm } from './form'

export default async function NewEmployeePage() {
  const [{ today }, attributes, people] = await Promise.all([api.health(), api.attributes(), api.people()])
  return (
    <>
      <p className="small"><Link href="/employees">← All people</Link></p>
      <h1>Add an employee</h1>
      <p className="muted">Fill in their details and preview which policies they will get before saving.</p>
      <NewEmployeeForm today={today} attributes={attributes} people={people} />
    </>
  )
}

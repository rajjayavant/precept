import Link from 'next/link'
import { DateBar } from '../../components/DateBar'
import { StatusBadge } from '../../components/Badges'
import { api } from '../../lib/api'
import { formatDate, location } from '../../lib/format'

export default async function EmployeesPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { today } = await api.health()
  const date = (await searchParams).date || today
  const employees = await api.employees(date)
  return (
    <>
      <div className="page-head">
        <div>
          <h1>People</h1>
          <p className="muted" style={{ margin: 0 }}>{employees.length} people on record on {formatDate(date)}</p>
        </div>
        <div className="row">
          <DateBar date={date} today={today} path="/employees" />
          <Link className="btn primary" href="/employees/new">Add employee</Link>
        </div>
      </div>
      <div className="card table-card">
        <table>
          <thead><tr><th>Name</th><th>Title</th><th>Department</th><th>Works in</th><th>Status</th></tr></thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.employeeId}>
                <td><Link href={`/employees/${e.employeeId}${date === today ? '' : `?date=${date}`}`}><strong>{e.name}</strong></Link></td>
                <td>{e.title} <span className="faint small">{e.level}</span></td>
                <td>{e.department}</td>
                <td>{location(null, e.workState, e.workCountry)}</td>
                <td><StatusBadge status={e.status} employed={e.employed} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

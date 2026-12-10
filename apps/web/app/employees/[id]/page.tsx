import Link from 'next/link'
import { DateBar } from '../../../components/DateBar'
import { StatusBadge } from '../../../components/Badges'
import { api } from '../../../lib/api'
import { formatDate, label, location } from '../../../lib/format'
import { EmployeeHistory } from './history'
import { PolicyList } from './policies'

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string; tab?: string }> }

export default async function EmployeePage({ params, searchParams }: Props) {
  const { id } = await params
  const { date: asked, tab } = await searchParams
  const { today } = await api.health()
  const date = asked || today
  const [{ record }, result] = await Promise.all([api.employee(id, date), api.policies(id, date)])
  const keep = (t?: string) => `?${new URLSearchParams({ ...(date !== today ? { date } : {}), ...(t ? { tab: t } : {}) })}`

  return (
    <>
      <p className="small"><Link href="/employees">← All people</Link></p>
      <div className="card">
        <div className="page-head" style={{ marginBottom: 0 }}>
          <div>
            <div className="row"><h1>{record.name}</h1><StatusBadge status={record.status} employed={result.employed} /></div>
            <p className="muted" style={{ margin: 0 }}>{record.title} · {record.department}</p>
          </div>
          <div className="row">
            <DateBar date={date} today={today} path={`/employees/${id}`} extra={tab ? { tab } : {}} />
            <Link className="btn" href={`/employees/${id}/edit`}>Edit</Link>
          </div>
        </div>
        <dl className="facts">
          <div><dt>Level</dt><dd>{record.level}</dd></div>
          <div><dt>Works in</dt><dd>{location(record.workCity, record.workState, record.workCountry)} · {label(record.workArrangement)}</dd></div>
          <div><dt>Lives in</dt><dd>{location(null, record.homeState, record.homeCountry)}</dd></div>
          <div><dt>Employment</dt><dd>{label(record.employmentType)}, {label(record.payType)}</dd></div>
          <div><dt>Manager</dt><dd>{result.manager ? <Link href={`/employees/${result.manager.employeeId}`}>{result.manager.name}</Link> : '—'}</dd></div>
          <div><dt>Started</dt><dd>{formatDate(record.joinDate)}{record.exitDate ? ` · left ${formatDate(record.exitDate)}` : ''}</dd></div>
        </dl>
      </div>

      <nav className="tabs">
        <Link href={`/employees/${id}${keep()}`} className={tab !== 'history' ? 'active' : ''}>Policies on {formatDate(date)}</Link>
        <Link href={`/employees/${id}${keep('history')}`} className={tab === 'history' ? 'active' : ''}>History</Link>
      </nav>
      {tab === 'history' ? <EmployeeHistory id={id} /> : <PolicyList result={result} />}
    </>
  )
}

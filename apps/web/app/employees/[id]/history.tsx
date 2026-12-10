import { ViaBadge } from '../../../components/Badges'
import { api } from '../../../lib/api'
import { formatDate, label, location } from '../../../lib/format'

/** Record changes and the stored assignment timeline. */
export async function EmployeeHistory({ id }: { id: string }) {
  const [{ history }, assignments] = await Promise.all([api.employee(id), api.assignments(id)])
  return (
    <>
      <div className="card table-card">
        <div style={{ padding: '1rem 1.25rem 0' }}><h2>Record changes</h2></div>
        <table>
          <thead><tr><th>From</th><th>To</th><th>What was recorded</th><th>Note</th></tr></thead>
          <tbody>
            {[...history].reverse().map((r) => (
              <tr key={r.validFrom}>
                <td className="nowrap">{formatDate(r.validFrom)}</td>
                <td className="nowrap">{formatDate(r.validTo)}</td>
                <td className="small">{r.title} ({r.level}), {r.department} · {location(r.workCity, r.workState, r.workCountry)} · {label(r.employmentType)} · {label(r.status)}</td>
                <td className="small muted">{r.changeNote ?? (r.validFrom === history[0]?.validFrom ? 'Hired' : '')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card table-card">
        <div style={{ padding: '1rem 1.25rem 0' }}>
          <h2>Assignment history</h2>
          <p className="small muted">What was assigned, from when to when, and why. Recorded up to today.</p>
        </div>
        <table>
          <thead><tr><th>Policy</th><th>From</th><th>To</th><th>How</th><th>Reason</th></tr></thead>
          <tbody>
            {assignments.map((a) => (
              <tr key={a.assignmentId}>
                <td><strong>{a.policyName}</strong></td>
                <td className="nowrap">{formatDate(a.validFrom)}</td>
                <td className="nowrap">{formatDate(a.validTo)}</td>
                <td><ViaBadge via={a.via} /></td>
                <td className="small muted">{a.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

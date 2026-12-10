import type { WriteResult } from '../lib/types'
import { formatDate } from '../lib/format'

/** What a save actually wrote. */
export function WriteSummary({ result, names }: { result: WriteResult; names: Record<string, string> }) {
  const { opened, closed, removed } = result.writes
  const policy = (id: string) => names[id] ?? id
  const total = opened.length + closed.length + removed.length
  return (
    <div className="notice ok">
      <strong>Saved.</strong> {result.change.note ?? ''}
      {total === 0 ? (
        <div className="small">No assignments changed yet{result.diffs.length > 0 ? ': they will be applied on the effective date.' : '.'}</div>
      ) : (
        <ul className="small" style={{ margin: '.4rem 0 0' }}>
          {opened.map((a) => <li key={`o${a.employeeId}${a.policyId}${a.validFrom}`}>Assigned {policy(a.policyId)} from {formatDate(a.validFrom)}</li>)}
          {closed.map((a) => <li key={`c${a.assignmentId}`}>Ended {policy(a.policyId)} on {formatDate(a.validTo)}</li>)}
          {removed.map((a) => <li key={`r${a.assignmentId}`}>Replanned {policy(a.policyId)}</li>)}
        </ul>
      )}
    </div>
  )
}

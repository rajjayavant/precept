import type { AssignmentDiff } from '@hr/core'
import { formatDate } from '../lib/format'

/** A preview in plain words: "Will switch Vacation: Standard Vacation → Senior Vacation". */
export function DiffView({ diffs, focusId, names = {} }: { diffs: AssignmentDiff[]; focusId?: string; names?: Record<string, string> }) {
  if (diffs.length === 0) return <p className="muted">No one's policies would change.</p>
  const ordered = [...diffs].sort((a, b) => Number(b.employeeId === focusId) - Number(a.employeeId === focusId))
  return (
    <div className="stack">
      {ordered.map((d) => (
        <div key={d.employeeId}>
          <h3>{d.name || d.employeeId} <span className="small faint">from {formatDate(d.effectiveFrom)}</span></h3>
          <ul className="diff">
            {d.switched.map((s) => <li key={s.to.policyId}>Will switch {s.to.categoryLabel}: {s.from.policyName} → <strong>{s.to.policyName}</strong></li>)}
            {d.gained.map((p) => <li key={p.policyId}>Will gain: <strong>{p.policyName}</strong> <span className="faint small">({p.categoryLabel})</span></li>)}
            {d.lost.map((p) => <li key={p.policyId}>Will lose: <strong>{p.policyName}</strong> <span className="faint small">({p.categoryLabel})</span></li>)}
            {d.managerChanged && <li>Manager will change to {names[d.managerChanged.to ?? ''] ?? 'nobody'}</li>}
            {d.groupsGained.map((g) => <li key={g}>Will join group {names[g] ?? g}</li>)}
            {d.groupsLost.map((g) => <li key={g}>Will leave group {names[g] ?? g}</li>)}
          </ul>
        </div>
      ))}
    </div>
  )
}

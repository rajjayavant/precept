import Link from 'next/link'
import { formatDate } from '../lib/format'
import type { RuleView } from '../lib/types'

export function RuleRow({ rule, showVersion }: { rule: RuleView; showVersion?: boolean }) {
  return (
    <tr>
      <td>
        <div className="row" style={{ gap: '.4rem' }}>
          <Link href={`/rules/${rule.ruleKey}`}><strong>{rule.name}</strong></Link>
          {rule.isOverride && <span className="badge override">Manual override</span>}
          {rule.effect === 'exclude' && <span className="badge danger">Exclusion</span>}
          {rule.status === 'draft' && <span className="badge warn">Draft</span>}
          {rule.status === 'active' && !rule.inEffect && rule.validTo === null && <span className="badge">Upcoming</span>}
          {showVersion && <span className="small faint">version {rule.version}</span>}
        </div>
        <div className="small muted">{rule.effect === 'exclude' ? 'Never gives' : 'Gives'} <strong>{rule.policyName}</strong> to: {rule.conditionText}</div>
      </td>
      <td className="small">{rule.priority}</td>
      <td className="small nowrap">{formatDate(rule.validFrom)} → {formatDate(rule.validTo)}</td>
      <td className="small">{rule.matchCount} {rule.matchCount === 1 ? 'person' : 'people'}</td>
    </tr>
  )
}

export function RuleTableHead() {
  return <thead><tr><th>Rule</th><th>Priority</th><th>Valid</th><th>Matches today</th></tr></thead>
}

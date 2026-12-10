import type { Explanation } from '@hr/core'
import { OUTCOME_LABEL } from '../lib/format'

/** The "Why?" disclosure: the summary sentence and every rule check, in plain words. */
export function WhyPanel({ explanation }: { explanation: Explanation }) {
  return (
    <details className="why">
      <summary>Why?</summary>
      <div className="why-panel">
        <p style={{ marginTop: 0 }}>{explanation.summary}</p>
        {explanation.ruleChecks.map((c) => (
          <div key={c.ruleId} className="rule-check">
            <div className="row">
              <strong className="small">{c.ruleName}</strong>
              {c.isOverride && <span className="badge override">Manual override</span>}
              {c.effect === 'exclude' && <span className="badge danger">Exclusion</span>}
              <span className={`badge ${c.outcome === 'won' ? 'ok' : c.outcome === 'blocking' ? 'danger' : ''}`}>{OUTCOME_LABEL[c.outcome]}</span>
              <span className="small faint">version {c.version} · priority {c.priority}</span>
            </div>
            {c.checks.length > 0 && (
              <ul className="checks">
                {c.checks.map((check, i) => <li key={i} className={check.passed ? 'pass' : 'fail'}>{check.text}</li>)}
              </ul>
            )}
          </div>
        ))}
      </div>
    </details>
  )
}

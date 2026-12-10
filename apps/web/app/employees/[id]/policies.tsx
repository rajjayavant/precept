import type { ResolvedPolicy, ResolveResult } from '@hr/core'
import { ViaBadge } from '../../../components/Badges'
import { WhyPanel } from '../../../components/WhyPanel'

/** Policies by category (already in category order from the engine), with groups and warnings. */
export function PolicyList({ result }: { result: ResolveResult }) {
  if (!result.employed) {
    return <div className="notice warn">{result.name} is not employed on this date, so no policies apply. Pick another date to see their policies.</div>
  }
  const byCategory = new Map<string, ResolvedPolicy[]>()
  for (const p of result.policies) byCategory.set(p.categoryLabel, [...(byCategory.get(p.categoryLabel) ?? []), p])
  return (
    <>
      {result.emptyCategories.length > 0 && (
        <div className="notice warn">Missing a required policy: {result.emptyCategories.join(', ')}. Add a rule or a default for these categories.</div>
      )}
      <div className="card">
        <h2>Groups</h2>
        {result.groups.length === 0 ? <p className="muted" style={{ margin: 0 }}>Not in any group.</p> : (
          <div className="chips">
            {result.groups.map((g) => (
              <span key={g.groupId} className="badge rule">{g.name} · {g.via === 'picked' ? 'hand-picked' : 'matches the group rule'}</span>
            ))}
          </div>
        )}
      </div>
      <div className="card">
        {[...byCategory].map(([category, policies]) => (
          <section key={category} className="category">
            <div className="small faint">{category}</div>
            {policies.map((p) => (
              <div key={p.policyId} style={{ marginTop: '.25rem' }}>
                <div className="policy-line">
                  <strong>{p.policyName}</strong>
                  <ViaBadge via={p.via} />
                  <WhyPanel explanation={p.explanation} />
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}

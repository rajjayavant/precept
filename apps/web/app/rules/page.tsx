import Link from 'next/link'
import { RuleRow, RuleTableHead } from '../../components/RuleRow'
import { api } from '../../lib/api'

export default async function RulesPage() {
  const categories = await api.rules()
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Rules</h1>
          <p className="muted" style={{ margin: 0 }}>
            Who gets which policy. Manual overrides beat every rule; otherwise the lowest priority number wins.
          </p>
        </div>
        <Link className="btn primary" href="/rules/new">New rule</Link>
      </div>
      {categories.map((c) => (
        <section key={c.categoryKey} className="card table-card">
          <div style={{ padding: '1rem 1.25rem .25rem' }}>
            <div className="row">
              <h2 style={{ margin: 0 }}>{c.label}</h2>
              <span className="badge">{c.limit === 'one' ? 'One per employee' : 'Can have many'}</span>
              {c.required && <span className="badge">Required</span>}
            </div>
            <p className="small muted" style={{ margin: '.3rem 0 .5rem' }}>
              {c.limit === 'one'
                ? c.defaultPolicy ? <>If no rule matches: <strong>{c.defaultPolicy.name}</strong></> : 'If no rule matches: nothing'
                : 'Every matching rule adds its policy; exclusions remove it.'}
            </p>
          </div>
          {c.rules.length === 0 ? <p className="small faint" style={{ padding: '0 1.25rem 1rem', margin: 0 }}>No rules: everyone gets the default.</p> : (
            <table><RuleTableHead /><tbody>{c.rules.map((r) => <RuleRow key={r.ruleId} rule={r} />)}</tbody></table>
          )}
        </section>
      ))}
    </>
  )
}

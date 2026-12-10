import Link from 'next/link'
import { RuleRow, RuleTableHead } from '../../../components/RuleRow'
import { api } from '../../../lib/api'
import { formatDate } from '../../../lib/format'

export default async function RuleVersionsPage({ params }: { params: Promise<{ ruleKey: string }> }) {
  const { ruleKey } = await params
  const versions = await api.ruleVersions(ruleKey)
  const latest = versions[0]
  return (
    <>
      <p className="small"><Link href="/rules">← All rules</Link></p>
      <h1>{latest?.name}</h1>
      <p className="muted">
        Every version of this rule, newest first. Older versions are kept so past dates still explain with the rule that applied then.
      </p>
      <div className="card table-card">
        <table><RuleTableHead /><tbody>{versions.map((v) => <RuleRow key={v.ruleId} rule={v} showVersion />)}</tbody></table>
      </div>
      <p className="small faint">Created by {latest?.createdBy} on {formatDate(latest?.createdAt)}.</p>
    </>
  )
}

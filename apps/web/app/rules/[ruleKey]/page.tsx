import type { Metadata } from 'next'
import { PageHeader } from '@/components/PageHeader'
import { RuleCard } from '@/components/rules/RuleCard'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'

type Props = { params: Promise<{ ruleKey: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const versions = await api.ruleVersions((await params).ruleKey)
  return { title: versions[0]?.name ?? 'Rule' }
}

export default async function RuleVersionsPage({ params }: Props) {
  const versions = await api.ruleVersions((await params).ruleKey)
  const latest = versions[0]
  return (
    <>
      <PageHeader
        title={latest?.name ?? 'Rule'}
        description="Every version of this rule, newest first. Older versions are kept so past dates still explain with the rule that applied then."
      />
      <section aria-labelledby="versions-title">
        <h2 id="versions-title" className="sr-only">Versions</h2>
        <ul className="space-y-2">{versions.map((v) => <RuleCard key={v.ruleId} rule={v} showVersion />)}</ul>
      </section>
      <p className="mt-4 text-caption text-fg-muted">Last saved by {latest?.createdBy} on <span className="font-mono">{formatDate(latest?.createdAt)}</span>.</p>
    </>
  )
}

import { ArrowRight, Pencil } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Keycap } from '@/components/brand/Keycap'
import { PageHeader } from '@/components/PageHeader'
import { DraftActions } from '@/components/rules/DraftActions'
import { EndRuleDialog } from '@/components/rules/EndRuleDialog'
import { VersionTimeline } from '@/components/rules/VersionTimeline'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { changesBy } from '@/lib/change-links'

type Props = { params: Promise<{ ruleKey: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const versions = await api.ruleVersions((await params).ruleKey)
  return { title: `${versions[0]?.name ?? 'Rule'} · Rules` }
}

export default async function RulePage({ params }: Props) {
  const { ruleKey } = await params
  const [{ today }, versions, categories, people, groups, log] = await Promise.all([
    api.health(), api.ruleVersions(ruleKey), api.categories(), api.people(), api.groups(), api.changes({ objectType: 'rule', objectId: ruleKey, limit: 200 }),
  ])
  const draft = versions.find((v) => v.status === 'draft')
  const active = versions.filter((v) => v.status === 'active')
  const current = active.find((v) => v.inEffect) ?? active[0]
  const shown = current ?? versions[0]
  if (!shown) return null
  const category = categories.find((c) => c.policies.some((p) => p.policyId === shown.policyId))
  const ended = !!current && current.validTo !== null && current.validTo <= today
  const upcoming = !!current && current.validFrom > today
  const status = !current ? 'Draft only' : ended ? 'Ended' : upcoming ? 'Starts later' : 'Active'
  const names = Object.fromEntries([...people.map((p) => [p.employeeId, p.name]), ...groups.map((g) => [g.groupId, g.name])])
  return (
    <>
      <PageHeader
        title={shown.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{category?.label}</span><ArrowRight aria-hidden className="size-3.5" /><span className="text-fg">{shown.policyName}</span>
            <Badge variant={status === 'Active' ? 'success' : status === 'Ended' ? 'outline' : 'warn'}>{status}</Badge>
            {shown.isOverride && <Badge variant="red">Manual override</Badge>}
            <span className="inline-flex items-center gap-1.5">Priority <Keycap className="h-6 min-w-7 text-[13px]">{shown.priority}</Keycap></span>
          </span>
        }
        actions={
          <span className="flex flex-wrap gap-2">
            {draft && <DraftActions draft={draft} names={names} />}
            {current && !ended && <Button asChild variant="secondary"><Link href={`/rules/${ruleKey}/edit`}><Pencil aria-hidden />Edit rule</Link></Button>}
            {current && !ended && category && <EndRuleDialog ruleKey={ruleKey} ruleName={shown.name} policyName={shown.policyName} limit={category.limit} today={today} names={names} />}
          </span>
        }
      />
      <section aria-labelledby="versions-title" className="rounded-xl border bg-surface-1 p-5 lg:p-6">
        <h2 id="versions-title" className="mb-3 text-section">Versions</h2>
        <p className="mb-4 max-w-2xl text-caption text-fg-muted">Older versions are kept, so past dates are still explained with the version that applied then.</p>
        <VersionTimeline versions={versions} changes={changesBy(log.entries, 'version')} />
      </section>
    </>
  )
}

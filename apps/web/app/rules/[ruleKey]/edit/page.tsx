import type { Metadata } from 'next'
import { PageHeader } from '@/components/PageHeader'
import { RuleBuilder } from '@/components/rules/builder/RuleBuilder'
import { api } from '@/lib/api'

type Props = { params: Promise<{ ruleKey: string }>; searchParams: Promise<{ draft?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const versions = await api.ruleVersions((await params).ruleKey)
  return { title: `Edit ${versions[0]?.name ?? 'rule'} · Rules` }
}

export default async function EditRulePage({ params, searchParams }: Props) {
  const [{ ruleKey }, { draft }] = await Promise.all([params, searchParams])
  const [{ today }, versions, categories, attributes, operators, groups, people, rules] = await Promise.all([
    api.health(), api.ruleVersions(ruleKey), api.categories(), api.attributes(), api.operators(), api.groups(), api.people(), api.rules(),
  ])
  // ?draft=1 (from the drafts list) edits the open draft; otherwise the version in effect.
  const openDraft = draft ? versions.find((v) => v.status === 'draft') : undefined
  const current = openDraft ?? versions.find((v) => v.status === 'active' && v.inEffect) ?? versions.find((v) => v.status === 'active') ?? versions[0]
  return (
    <>
      <PageHeader title={`Edit “${current?.name ?? 'rule'}”${current?.status === 'draft' ? ' (draft)' : ''}`}
        description={current?.status === 'draft'
          ? 'Change the draft and save it again, or activate it. Nothing changes for anyone until it is active.'
          : 'Saving creates a new version from the effective date. Earlier dates keep the current version.'} />
      <RuleBuilder today={today} categories={categories} rules={rules} meta={{ attributes, operators, groups, people }} existing={current} />
    </>
  )
}

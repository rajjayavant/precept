import type { Metadata } from 'next'
import { PageHeader } from '@/components/PageHeader'
import { RuleBuilder } from '@/components/rules/builder/RuleBuilder'
import { api } from '@/lib/api'

type Props = { params: Promise<{ ruleKey: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const versions = await api.ruleVersions((await params).ruleKey)
  return { title: `Edit ${versions[0]?.name ?? 'rule'} · Rules` }
}

export default async function EditRulePage({ params }: Props) {
  const { ruleKey } = await params
  const [{ today }, versions, categories, attributes, operators, groups, people] = await Promise.all([
    api.health(), api.ruleVersions(ruleKey), api.categories(), api.attributes(), api.operators(), api.groups(), api.people(),
  ])
  const current = versions.find((v) => v.status === 'active' && v.inEffect) ?? versions.find((v) => v.status === 'active') ?? versions[0]
  return (
    <>
      <PageHeader title={`Edit “${current?.name ?? 'rule'}”`} description="Saving creates a new version from the effective date. Earlier dates keep the current version." />
      <RuleBuilder today={today} categories={categories} meta={{ attributes, operators, groups, people }} existing={current} />
    </>
  )
}

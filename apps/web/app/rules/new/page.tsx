import type { Metadata } from 'next'
import { PageHeader } from '@/components/PageHeader'
import { api } from '@/lib/api'
import { RuleBuilder } from '@/components/rules/builder/RuleBuilder'

export const metadata: Metadata = { title: 'New rule' }

export default async function NewRulePage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ category }, { today }, categories, attributes, operators, groups, people, rules] = await Promise.all([
    searchParams, api.health(), api.categories(), api.attributes(), api.operators(), api.groups(), api.people(), api.rules(),
  ])
  return (
    <>
      <PageHeader title="New rule" description="Choose a policy, describe who should get it, and preview the impact before you activate it." />
      <RuleBuilder today={today} categories={categories} rules={rules} initialCategory={category} meta={{ attributes, operators, groups, people }} />
    </>
  )
}

import Link from 'next/link'
import { api } from '../../../lib/api'
import { RuleBuilder } from './builder'

export default async function NewRulePage() {
  const [{ today }, categories, attributes, operators, groups, people] = await Promise.all([
    api.health(), api.categories(), api.attributes(), api.operators(), api.groups(), api.people(),
  ])
  return (
    <>
      <p className="small"><Link href="/rules">← All rules</Link></p>
      <h1>New rule</h1>
      <p className="muted">Choose a policy, describe who should get it, and preview the impact before activating.</p>
      <RuleBuilder today={today} categories={categories} attributes={attributes} operators={operators} groups={groups} people={people} />
    </>
  )
}

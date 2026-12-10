import { describe, expect, test } from 'bun:test'
import { explain } from '../src/index'
import { SAMPLE_TODAY, sampleData } from '../src/fixtures/sample'
import { resolveOne } from './helpers'

const why = (employeeId: string, policyId: string, date = SAMPLE_TODAY) => explain(sampleData, employeeId, policyId, date)

describe('explain', () => {
  test('rule versions: each date is explained with the version in effect then', () => {
    const march = why('emp_priya', 'pol_vacation_senior', '2026-03-01')
    const senior = march.ruleChecks.find((c) => c.ruleKey === 'senior_vacation')
    expect(senior).toMatchObject({ version: 1, outcome: 'no_match' })
    expect(senior?.checks[0]?.text).toBe('Tenure (years) is at least 3 (actual: 2)')
    expect(march.summary).toBe('Not given: Senior Vacation. No rule for it matched; the category default Standard Vacation applies.')

    const august = why('emp_priya', 'pol_vacation_senior', '2026-08-01')
    expect(august.ruleChecks.find((c) => c.ruleKey === 'senior_vacation')).toMatchObject({ version: 2, outcome: 'won' })
    expect(august.summary).toBe('Senior Vacation, from rule "Senior Vacation" (v2, priority 20).')
  })

  test('a policy the employee has: same explanation as resolve', () => {
    const resolved = resolveOne(sampleData, 'emp_maya', SAMPLE_TODAY).policies.find((p) => p.policyId === 'pol_vacation_exec')
    expect(why('emp_maya', 'pol_vacation_exec')).toEqual(resolved?.explanation ?? { summary: '', ruleChecks: [] })
  })

  test('outranked', () => {
    expect(why('emp_maya', 'pol_vacation_senior').summary).toBe(
      'Not given: Senior Vacation. Its rule "Senior Vacation" matched but was outranked: Exec Vacation applies from rule "Execs get Exec Vacation" (v1, priority 10).',
    )
  })

  test('the category default, when a rule wins instead', () => {
    expect(why('emp_maya', 'pol_vacation_standard').summary).toBe(
      'Not given: Standard Vacation. It is the category default, but Exec Vacation applies from rule "Execs get Exec Vacation" (v1, priority 10).',
    )
  })

  test('blocked by an exclude', () => {
    const e = why('emp_arjun', 'pol_app_github')
    expect(e.summary).toBe('Not given: GitHub. Blocked by rule "No GitHub for contractors" (v1, priority 30), which outranks "Engineers get GitHub".')
    expect(e.ruleChecks.map((c) => [c.ruleKey, c.outcome])).toEqual([['no_github_contractors', 'blocking'], ['github_engineering', 'blocked']])
  })

  test('no rule matched, in a "many" category', () => {
    const e = why('emp_tom', 'pol_app_salesforce')
    expect(e.summary).toBe('Not given: Salesforce. No rule for it matched.')
    expect(e.ruleChecks[0]?.checks[0]?.text).toBe('Department is Sales (actual: Finance)')
  })

  test('not employed', () => {
    expect(why('emp_ben', 'pol_app_slack', '2026-08-31')).toEqual({
      summary: 'Not given: Slack. Ben Foster is not employed on 2026-08-31.', ruleChecks: [],
    })
  })

  test('rules not in effect are listed as such', () => {
    const ended = { ...sampleData, rules: sampleData.rules.map((r) => (r.ruleKey === 'salesforce_sales' ? { ...r, validTo: '2026-01-01' } : r)) }
    const e = explain(ended, 'emp_james', 'pol_app_salesforce', SAMPLE_TODAY)
    expect(e.ruleChecks).toMatchObject([{ ruleKey: 'salesforce_sales', outcome: 'not_in_effect', checks: [] }])
    expect(e.summary).toBe('Not given: Salesforce. No rule for it matched.')
  })

  test('an unknown policy is an error', () => {
    expect(() => why('emp_maya', 'pol_nope')).toThrow('Unknown policy')
  })
})

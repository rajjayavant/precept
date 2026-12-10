import type { Condition } from '../types/condition'
import type { Rule } from '../types/domain'

const START = '2025-01-01'

interface RuleSpec {
  key: string; name: string; policyId: string; condition: Condition; priority: number
  effect?: Rule['effect']; isOverride?: boolean; version?: number; validFrom?: string; validTo?: string | null
}

function rule(s: RuleSpec): Rule {
  const version = s.version ?? 1
  return {
    ruleId: `rule_${s.key}_v${version}`, ruleKey: s.key, version, name: s.name, policyId: s.policyId,
    condition: s.condition, effect: s.effect ?? 'include', priority: s.priority, isOverride: s.isOverride ?? false,
    validFrom: s.validFrom ?? START, validTo: s.validTo ?? null, status: 'active',
    createdBy: 'usr_hannah', createdAt: `${s.validFrom ?? START}T09:00:00.000Z`,
  }
}

const is = (attribute: string, value: unknown): Condition => ({ attribute, operator: 'eq', value })
const US: Condition = is('workCountry', 'US')
const EVERYONE: Condition = { all: [] }

export const sampleRules: Rule[] = [
  // Vacation (one)
  rule({ key: 'exec_vacation', name: 'Execs get Exec Vacation', policyId: 'pol_vacation_exec', priority: 10, condition: is('level', 'EXEC') }),
  rule({ key: 'senior_vacation', name: 'Senior Vacation', policyId: 'pol_vacation_senior', priority: 20, version: 1, validTo: '2026-07-01',
    condition: { attribute: 'tenureYears', operator: 'gte', value: 3 } }),
  rule({ key: 'senior_vacation', name: 'Senior Vacation', policyId: 'pol_vacation_senior', priority: 20, version: 2, validFrom: '2026-07-01',
    condition: { attribute: 'tenureYears', operator: 'gte', value: 2 } }),
  // Sick (one)
  rule({ key: 'ca_sick', name: 'California sick leave', policyId: 'pol_sick_ca', priority: 10, condition: is('workState', 'CA') }),
  // Pay schedule (one)
  rule({ key: 'global_monthly', name: 'Global employees paid monthly', policyId: 'pol_pay_monthly', priority: 10,
    condition: { attribute: 'workCountry', operator: 'neq', value: 'US' } }),
  rule({ key: 'arjun_monthly', name: 'Always pay Arjun monthly', policyId: 'pol_pay_monthly', priority: 10, isOverride: true,
    condition: { employeeIn: ['emp_arjun'] } }),
  // Work schedule, shift policy (one)
  rule({ key: 'hourly_shifts', name: 'Hourly staff work shifts', policyId: 'pol_work_hourly', priority: 10, condition: is('payType', 'hourly') }),
  rule({ key: 'hourly_overtime', name: 'Hourly W-2 overtime', policyId: 'pol_shift_overtime', priority: 10, condition: { all: [
    is('payType', 'hourly'), { attribute: 'employmentType', operator: 'in', value: ['full_time', 'part_time'] }, US,
  ] } }),
  // Holiday calendar, medical, retirement, expense (one)
  rule({ key: 'india_holidays', name: 'India holiday calendar', policyId: 'pol_holiday_in', priority: 10, condition: is('workCountry', 'IN') }),
  rule({ key: 'india_medical', name: 'India group medical cover', policyId: 'pol_medical_in', priority: 10, condition: is('workCountry', 'IN') }),
  rule({ key: 'us_ppo', name: 'US employees get the PPO', policyId: 'pol_medical_us_ppo', priority: 20,
    condition: { all: [US, { attribute: 'employmentType', operator: 'neq', value: 'contractor' }] } }),
  rule({ key: 'enhanced_401k', name: '401k Enhanced Match at 5 years', policyId: 'pol_401k_enhanced', priority: 10,
    condition: { all: [US, { attribute: 'tenureYears', operator: 'gte', value: 5 }] } }),
  rule({ key: 'standard_401k', name: '401k for US employees', policyId: 'pol_401k_standard', priority: 20,
    condition: { all: [US, { attribute: 'employmentType', operator: 'neq', value: 'contractor' }] } }),
  rule({ key: 'exec_expense', name: 'Exec expense policy', policyId: 'pol_expense_exec', priority: 10, condition: is('level', 'EXEC') }),
  // Perks (many)
  rule({ key: 'eng_monitor_stipend', name: 'Engineering monitor and keyboard stipend', policyId: 'pol_perk_monitor', priority: 10, condition: is('department', 'Engineering') }),
  rule({ key: 'gym_full_time', name: 'Gym stipend for full-time staff', policyId: 'pol_perk_gym', priority: 20, condition: is('employmentType', 'full_time') }),
  rule({ key: 'us_commuter', name: 'Commuter benefit for US office-goers', policyId: 'pol_perk_commuter', priority: 30,
    condition: { all: [{ attribute: 'workArrangement', operator: 'in', value: ['onsite', 'hybrid'] }, US] } }),
  // App access (many)
  rule({ key: 'slack_everyone', name: 'Everyone gets Slack', policyId: 'pol_app_slack', priority: 10, condition: EVERYONE }),
  rule({ key: 'github_engineering', name: 'Engineers get GitHub', policyId: 'pol_app_github', priority: 20, condition: is('department', 'Engineering') }),
  rule({ key: 'no_github_contractors', name: 'No GitHub for contractors', policyId: 'pol_app_github', priority: 30, effect: 'exclude',
    condition: is('employmentType', 'contractor') }),
  rule({ key: 'salesforce_sales', name: 'Sales gets Salesforce', policyId: 'pol_app_salesforce', priority: 40, condition: is('department', 'Sales') }),
  rule({ key: 'notion_ai_pilot', name: 'Notion AI for the pilot program', policyId: 'pol_app_notion_ai', priority: 50, condition: { inGroup: 'pilot-program' } }),
  // Compliance training (many)
  rule({ key: 'harassment_everyone', name: 'Everyone takes harassment training', policyId: 'pol_training_harassment', priority: 10, condition: EVERYONE }),
  rule({ key: 'security_everyone', name: 'Everyone takes security awareness', policyId: 'pol_training_security', priority: 20, condition: EVERYONE }),
  rule({ key: 'manager_harassment', name: 'Managers take manager harassment training', policyId: 'pol_training_manager', priority: 30, condition: is('isManager', true) }),
  rule({ key: 'ca_resident_training', name: 'California residents training', policyId: 'pol_training_ca_resident', priority: 40, condition: is('homeState', 'CA') }),
  rule({ key: 'meal_rest_training', name: 'California hourly staff: meal and rest breaks', policyId: 'pol_training_meal_rest', priority: 50, condition: { inGroup: 'california-hourly' } }),
  // Acknowledgements, equipment (many)
  rule({ key: 'ca_meal_ack', name: 'California workers sign the meal break policy', policyId: 'pol_ack_ca_meal', priority: 10, condition: is('workState', 'CA') }),
  rule({ key: 'laptop_employees', name: 'Employees get a laptop', policyId: 'pol_equip_laptop', priority: 10,
    condition: { attribute: 'employmentType', operator: 'neq', value: 'contractor' } }),
  rule({ key: 'monitor_engineering', name: 'Engineers get a monitor', policyId: 'pol_equip_monitor', priority: 20, condition: is('department', 'Engineering') }),
]

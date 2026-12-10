import type { Policy, PolicyCategory } from '../types/domain'
import { STANDARD_CATEGORIES } from '../config/categories'

const p = (policyId: string, categoryKey: string, name: string, settings: Record<string, unknown>, description: string | null = null): Policy =>
  ({ policyId, categoryKey, name, description, settings, active: true })

export const samplePolicies: Policy[] = [
  p('pol_vacation_standard', 'time_off.vacation', 'Standard Vacation', { daysPerYear: 15, accrual: 'monthly', carryoverDays: 5 }),
  p('pol_vacation_senior', 'time_off.vacation', 'Senior Vacation', { daysPerYear: 20, accrual: 'monthly', carryoverDays: 10 }),
  p('pol_vacation_exec', 'time_off.vacation', 'Exec Vacation', { daysPerYear: 25, accrual: 'upfront', carryoverDays: 10 }),
  p('pol_sick_standard', 'time_off.sick', 'Standard Sick Leave', { daysPerYear: 10 }),
  p('pol_sick_ca', 'time_off.sick', 'CA Sick Leave', { hoursPerYear: 40, accrualHoursPer: 30, jurisdiction: 'CA' }, 'Meets California paid sick leave law'),
  p('pol_parental_standard', 'time_off.parental', 'Standard Parental Leave', { weeksPaid: 16 }),
  p('pol_pay_biweekly', 'pay_schedule', 'Bi-weekly US', { frequency: 'biweekly', currency: 'USD', anchorDate: '2026-01-02' }),
  p('pol_pay_monthly', 'pay_schedule', 'Monthly', { frequency: 'monthly', payDay: 'last_business_day' }),
  p('pol_work_standard', 'work_schedule', 'Standard Mon to Fri', { days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], hoursPerDay: 8 }),
  p('pol_work_hourly', 'work_schedule', 'Hourly Shifts', { scheduling: 'shift', minRestHoursBetweenShifts: 10 }),
  p('pol_shift_overtime', 'shift_policy', 'Hourly W-2 overtime', { overtimeAfterHoursPerDay: 8, overtimeAfterHoursPerWeek: 40, multiplier: 1.5, clockInLocations: ['warehouse'] }),
  p('pol_holiday_us', 'holiday_calendar', 'US Holidays', { country: 'US', days: 11 }),
  p('pol_holiday_in', 'holiday_calendar', 'India Holidays', { country: 'IN', days: 12 }),
  p('pol_medical_in', 'benefit.medical', 'India Group Cover', { insurer: 'Star Health', sumInsuredInr: 500000 }),
  p('pol_medical_us_ppo', 'benefit.medical', 'US PPO', { carrier: 'Aetna', plan: 'PPO 1000', employerShare: 0.9 }),
  p('pol_401k_enhanced', 'benefit.retirement', '401k Enhanced Match', { matchPercent: 6, vestingYears: 0 }),
  p('pol_401k_standard', 'benefit.retirement', '401k Standard', { matchPercent: 4, vestingYears: 3 }),
  p('pol_expense_standard', 'expense', 'Standard Expense', { mealsPerDay: 75, approval: 'manager' }),
  p('pol_expense_exec', 'expense', 'Exec Expense', { mealsPerDay: 150, approval: 'cfo', businessClassFlightsOverHours: 6 }),
  p('pol_perk_monitor', 'benefit.perk', 'Monitor and Keyboard Stipend', { amount: 500, currency: 'USD', oneTime: true }),
  p('pol_perk_gym', 'benefit.perk', 'Gym Stipend', { amountPerMonth: 50, currency: 'USD' }),
  p('pol_perk_commuter', 'benefit.perk', 'Commuter Benefit', { amountPerMonth: 150, currency: 'USD', pretax: true }),
  p('pol_app_slack', 'app_access', 'Slack', { provider: 'Slack', role: 'member' }),
  p('pol_app_github', 'app_access', 'GitHub', { provider: 'GitHub', org: 'foresight', role: 'member' }),
  p('pol_app_salesforce', 'app_access', 'Salesforce', { provider: 'Salesforce', license: 'Sales Cloud' }),
  p('pol_app_notion_ai', 'app_access', 'Notion AI', { provider: 'Notion', addOn: 'AI' }),
  p('pol_training_harassment', 'compliance_training', 'Workplace Harassment Training', { dueWithinDays: 30, renewEveryMonths: 24 }),
  p('pol_training_security', 'compliance_training', 'Security Awareness Training', { dueWithinDays: 30, renewEveryMonths: 12 }),
  p('pol_training_manager', 'compliance_training', 'Manager Harassment Training', { dueWithinDays: 60, hours: 2 }, 'Extra training for people managers'),
  p('pol_training_ca_resident', 'compliance_training', 'California Resident Training', { dueWithinDays: 30 }),
  p('pol_training_meal_rest', 'compliance_training', 'Meal and Rest Break Training', { dueWithinDays: 14 }),
  p('pol_ack_ca_meal', 'acknowledgement', 'CA Meal Break Policy', { documentUrl: 'https://intranet.foresight.example/policies/ca-meal-break', signWithinDays: 7 }),
  p('pol_equip_laptop', 'equipment', 'Laptop', { model: 'MacBook Pro 14', refreshYears: 3 }),
  p('pol_equip_monitor', 'equipment', 'Monitor', { model: '27-inch 4K', quantity: 1 }),
]

const DEFAULTS: Record<string, string> = {
  'time_off.vacation': 'pol_vacation_standard',
  'time_off.sick': 'pol_sick_standard',
  'time_off.parental': 'pol_parental_standard',
  pay_schedule: 'pol_pay_biweekly',
  work_schedule: 'pol_work_standard',
  holiday_calendar: 'pol_holiday_us',
  expense: 'pol_expense_standard',
}

export const sampleCategories: PolicyCategory[] = STANDARD_CATEGORIES.map((c) => ({
  ...c, defaultPolicyId: DEFAULTS[c.categoryKey] ?? null,
}))

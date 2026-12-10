import type { PolicyCategory } from '../types/domain'

/** The starter category list. "one" means one policy at a time; "many" policies stack. */
export const STANDARD_CATEGORIES: readonly Omit<PolicyCategory, 'defaultPolicyId'>[] = [
  { categoryKey: 'time_off.vacation', label: 'Vacation', limit: 'one', required: true, sortOrder: 10 },
  { categoryKey: 'time_off.sick', label: 'Sick leave', limit: 'one', required: true, sortOrder: 20 },
  { categoryKey: 'time_off.parental', label: 'Parental leave', limit: 'one', required: true, sortOrder: 30 },
  { categoryKey: 'pay_schedule', label: 'Pay schedule', limit: 'one', required: true, sortOrder: 40 },
  { categoryKey: 'work_schedule', label: 'Work schedule', limit: 'one', required: true, sortOrder: 50 },
  { categoryKey: 'shift_policy', label: 'Shift policy', limit: 'one', required: false, sortOrder: 60 },
  { categoryKey: 'holiday_calendar', label: 'Holiday calendar', limit: 'one', required: true, sortOrder: 70 },
  { categoryKey: 'benefit.medical', label: 'Medical plan', limit: 'one', required: false, sortOrder: 80 },
  { categoryKey: 'benefit.retirement', label: 'Retirement plan', limit: 'one', required: false, sortOrder: 90 },
  { categoryKey: 'expense', label: 'Expense policy', limit: 'one', required: true, sortOrder: 100 },
  { categoryKey: 'benefit.perk', label: 'Perks and stipends', limit: 'many', required: false, sortOrder: 110 },
  { categoryKey: 'app_access', label: 'App access', limit: 'many', required: false, sortOrder: 120 },
  { categoryKey: 'compliance_training', label: 'Compliance training', limit: 'many', required: false, sortOrder: 130 },
  { categoryKey: 'acknowledgement', label: 'Policy acknowledgements', limit: 'many', required: false, sortOrder: 140 },
  { categoryKey: 'equipment', label: 'Equipment', limit: 'many', required: false, sortOrder: 150 },
]

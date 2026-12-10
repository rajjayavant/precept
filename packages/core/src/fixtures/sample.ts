// The sample company: used by tests now and seeded into the database later.
// Import from '@hr/core/fixtures', not from the main entry.
import type { Dataset, User } from '../types/domain'
import { sampleEmployees } from './employees'
import { sampleGroupPicks, sampleGroups } from './groups'
import { sampleCategories, samplePolicies } from './policies'
import { sampleRules } from './rules'

export const SAMPLE_TODAY = '2026-12-10'

export const sampleData: Dataset = {
  employees: sampleEmployees,
  groups: sampleGroups,
  groupPicks: sampleGroupPicks,
  categories: sampleCategories,
  policies: samplePolicies,
  rules: sampleRules,
}

export const sampleUsers: User[] = [
  { userId: 'usr_admin', name: 'Maya Chen', role: 'admin', employeeId: 'emp_maya' },
  { userId: 'usr_hr', name: 'Hannah Lee', role: 'hr', employeeId: null },
  { userId: 'system', name: 'System', role: 'system', employeeId: null },
]

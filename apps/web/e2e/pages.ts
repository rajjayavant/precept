/** Every page, with a stable seeded subject. */
export const PAGES = [
  { name: 'employees', path: '/employees' },
  { name: 'employee', path: '/employees/emp_maya' },
  { name: 'employee-past', path: '/employees/emp_priya?date=2026-02-01' },
  { name: 'employee-history', path: '/employees/emp_priya?tab=history' },
  { name: 'employee-edit', path: '/employees/emp_sofia/edit' },
  { name: 'employee-new', path: '/employees/new' },
  { name: 'rules', path: '/rules' },
  { name: 'rule-versions', path: '/rules/senior_vacation' },
  { name: 'rule-new', path: '/rules/new' },
  { name: 'rule-edit', path: '/rules/senior_vacation/edit' },
  { name: 'groups', path: '/groups' },
  { name: 'group', path: '/groups/engineering-leads' },
  { name: 'group-definition', path: '/groups/engineering-leads?tab=definition' },
  { name: 'group-new', path: '/groups/new' },
] as const

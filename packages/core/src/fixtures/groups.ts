import type { Group, GroupPick } from '../types/domain'

export const sampleGroups: Group[] = [
  {
    groupId: 'pilot-program', validFrom: '2025-01-01', validTo: null, name: 'Pilot program',
    description: 'Hand-picked early adopters of new tools', condition: null,
  },
  {
    groupId: 'california-hourly', validFrom: '2025-01-01', validTo: null, name: 'California hourly staff',
    description: 'Hourly workers based in California',
    condition: { all: [{ attribute: 'workState', operator: 'eq', value: 'CA' }, { attribute: 'payType', operator: 'eq', value: 'hourly' }] },
  },
  {
    groupId: 'engineering-leads', validFrom: '2025-01-01', validTo: null, name: 'Engineering leads',
    description: 'Engineering people managers',
    condition: { all: [{ attribute: 'department', operator: 'eq', value: 'Engineering' }, { attribute: 'isManager', operator: 'eq', value: true }] },
  },
]

export const sampleGroupPicks: GroupPick[] = [
  { groupId: 'pilot-program', employeeId: 'emp_daniel', mode: 'include', validFrom: '2026-03-01', validTo: null, addedBy: 'usr_hannah' },
  { groupId: 'pilot-program', employeeId: 'emp_priya', mode: 'include', validFrom: '2026-11-01', validTo: null, addedBy: 'usr_daniel' },
  { groupId: 'engineering-leads', employeeId: 'emp_wei', mode: 'exclude', validFrom: '2025-06-01', validTo: null, addedBy: 'usr_hannah' },
]

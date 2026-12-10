// Sample employees. Each person exercises at least one scenario (see the numbered comments).
import type { Employee } from '../types/domain'

const US = 'Foresight Inc.'
const IN = 'Foresight India Pvt Ltd'

/** A record with sensible defaults; scenarios override what matters. */
function emp(fields: Pick<Employee, 'employeeId' | 'name' | 'email' | 'joinDate' | 'title' | 'level' | 'department'> & Partial<Employee>): Employee {
  return {
    validFrom: fields.joinDate, validTo: null, exitDate: null, status: 'active',
    employmentType: 'full_time', payType: 'salaried', legalEntity: US, managerId: null,
    workCountry: 'US', workState: null, workCity: null, workArrangement: 'hybrid',
    homeCountry: 'US', homeState: null, custom: {}, changeNote: null,
    ...fields,
  }
}

// 1. CEO, EXEC, in California: top of the org chart.
const maya = emp({
  employeeId: 'emp_maya', name: 'Maya Chen', email: 'maya.chen@foresight.example', joinDate: '2019-03-04',
  title: 'Chief Executive Officer', level: 'EXEC', department: 'Executive',
  workState: 'CA', workCity: 'San Francisco', workArrangement: 'onsite', homeState: 'CA',
  custom: { costCenter: 'CC-100' },
})

// 2. Priya relocates from Mumbai to San Francisco on 2026-06-01.
const priyaMumbai = emp({
  employeeId: 'emp_priya', name: 'Priya Sharma', email: 'priya.sharma@foresight.example', joinDate: '2023-08-01',
  validTo: '2026-06-01', title: 'Software Engineer II', level: 'IC3', department: 'Engineering', legalEntity: IN,
  managerId: 'emp_daniel', workCountry: 'IN', workState: 'MH', workCity: 'Mumbai', homeCountry: 'IN', homeState: 'MH',
})
const priyaSF = {
  ...priyaMumbai, validFrom: '2026-06-01', validTo: null, legalEntity: US,
  workCountry: 'US', workState: 'CA', workCity: 'San Francisco', homeCountry: 'US', homeState: 'CA',
  changeNote: 'Relocated from Mumbai to San Francisco',
}

// 3. James is promoted from VP to EXEC on 2026-09-01.
const jamesVP = emp({
  employeeId: 'emp_james', name: 'James Okafor', email: 'james.okafor@foresight.example', joinDate: '2020-05-11',
  validTo: '2026-09-01', title: 'VP of Sales', level: 'VP', department: 'Sales', managerId: 'emp_maya',
  workState: 'NY', workCity: 'New York', homeState: 'NY',
})
const jamesExec = { ...jamesVP, validFrom: '2026-09-01', validTo: null, title: 'Chief Revenue Officer', level: 'EXEC', changeNote: 'Promoted to CRO' }

// 4. Sofia reaches 2 years of tenure on 2026-12-20.
const sofia = emp({
  employeeId: 'emp_sofia', name: 'Sofia Alvarez', email: 'sofia.alvarez@foresight.example', joinDate: '2024-12-20',
  title: 'Marketing Specialist', level: 'IC2', department: 'Marketing', managerId: 'emp_james',
  workState: 'TX', workCity: 'Austin', homeState: 'TX',
})

// 5. Tom reaches 5 years of tenure on 2026-12-15.
const tom = emp({
  employeeId: 'emp_tom', name: 'Tom Becker', email: 'tom.becker@foresight.example', joinDate: '2021-12-15',
  title: 'Senior Accountant', level: 'IC4', department: 'Finance', managerId: 'emp_maya',
  workState: 'IL', workCity: 'Chicago', workArrangement: 'onsite', homeState: 'IL',
})

// 6. Lena moves from Engineering to Sales on 2026-10-01.
const lenaEng = emp({
  employeeId: 'emp_lena', name: 'Lena Novak', email: 'lena.novak@foresight.example', joinDate: '2022-02-07',
  validTo: '2026-10-01', title: 'Solutions Engineer', level: 'IC3', department: 'Engineering', managerId: 'emp_daniel',
  workState: 'CO', workCity: 'Denver', workArrangement: 'remote', homeState: 'CO',
})
const lenaSales = { ...lenaEng, validFrom: '2026-10-01', validTo: null, title: 'Account Executive', department: 'Sales', managerId: 'emp_james', changeNote: 'Moved to Sales' }

// 7. Carlos: hourly W-2 warehouse associate in California.
const carlos = emp({
  employeeId: 'emp_carlos', name: 'Carlos Rivera', email: 'carlos.rivera@foresight.example', joinDate: '2023-03-20',
  title: 'Warehouse Associate', level: 'IC1', department: 'Operations', payType: 'hourly', managerId: 'emp_maya',
  workState: 'CA', workCity: 'Fresno', workArrangement: 'onsite', homeState: 'CA',
})

// 8. Arjun: US contractor in Engineering. Override pays him monthly; GitHub is blocked.
const arjun = emp({
  employeeId: 'emp_arjun', name: 'Arjun Mehta', email: 'arjun.mehta@contractor.example', joinDate: '2025-04-14',
  title: 'Contract Engineer', level: 'IC4', department: 'Engineering', employmentType: 'contractor', managerId: 'emp_daniel',
  workState: 'WA', workCity: 'Seattle', workArrangement: 'remote', homeState: 'WA',
})

// 9. Noah: remote, attached to the New York office, lives in California.
const noah = emp({
  employeeId: 'emp_noah', name: 'Noah Williams', email: 'noah.williams@foresight.example', joinDate: '2022-09-12',
  title: 'Product Designer', level: 'IC4', department: 'Design', managerId: 'emp_maya',
  workState: 'NY', workCity: 'New York', workArrangement: 'remote', homeState: 'CA',
})

// 10. Daniel: Engineering manager with reports; engineering-leads by condition, pilot by pick.
const daniel = emp({
  employeeId: 'emp_daniel', name: 'Daniel Kim', email: 'daniel.kim@foresight.example', joinDate: '2020-01-06',
  title: 'Engineering Manager', level: 'M2', department: 'Engineering', managerId: 'emp_maya',
  workState: 'WA', workCity: 'Seattle', homeState: 'WA',
})

// 10b. Wei: Engineering lead whose only report leaves on 2026-08-31 (isManager flips);
//      matches engineering-leads by condition but is excluded by a pick.
const wei = emp({
  employeeId: 'emp_wei', name: 'Wei Zhang', email: 'wei.zhang@foresight.example', joinDate: '2021-06-14',
  title: 'Engineering Lead', level: 'M1', department: 'Engineering', managerId: 'emp_daniel',
  workState: 'OR', workCity: 'Portland', workArrangement: 'remote', homeState: 'OR',
})

// 11. Ben: resigned, exit date 2026-08-31 (employed on the 30th, not on the 31st).
const benActive = emp({
  employeeId: 'emp_ben', name: 'Ben Foster', email: 'ben.foster@foresight.example', joinDate: '2023-04-03',
  validTo: '2026-08-31', title: 'Software Engineer', level: 'IC2', department: 'Engineering', managerId: 'emp_wei',
  workState: 'OR', workCity: 'Portland', homeState: 'OR',
})
const benGone = { ...benActive, validFrom: '2026-08-31', validTo: null, status: 'terminated' as const, exitDate: '2026-08-31', changeNote: 'Resigned' }

// 12. Zoe: pre-hire, joins 2027-01-04 (used for the onboarding preview).
const zoe = emp({
  employeeId: 'emp_zoe', name: 'Zoe Martin', email: 'zoe.martin@foresight.example', joinDate: '2027-01-04',
  validFrom: '2026-11-20', status: 'pre_hire', title: 'Software Engineer', level: 'IC2', department: 'Engineering',
  managerId: 'emp_wei', workState: 'CA', workCity: 'San Francisco', homeState: 'CA',
})

export const sampleEmployees: Employee[] = [
  maya, priyaMumbai, priyaSF, jamesVP, jamesExec, sofia, tom, lenaEng, lenaSales,
  carlos, arjun, noah, daniel, wei, benActive, benGone, zoe,
]

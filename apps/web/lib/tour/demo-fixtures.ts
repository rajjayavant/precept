// The seeded people and policies the tour shows (packages/core fixtures, seeded by db:reset).
export const DEMO = {
  /** Maya Chen: EXEC in California. Exec Vacation wins; Senior Vacation also matches and is outranked. */
  execInCa: { employeeId: 'emp_maya', name: 'Maya Chen', vacationPolicyId: 'pol_vacation_exec' },
  /** Carlos Rivera: hourly warehouse employee in California. The tour moves him to New York (preview only). */
  hourly: { employeeId: 'emp_carlos', name: 'Carlos Rivera', newWorkState: 'NY' },
} as const

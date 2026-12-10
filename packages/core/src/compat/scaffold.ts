// Kept only because apps/api (scaffold) still imports it. The API task replaces
// that usage with Employee.name; delete this file then.

/** @deprecated Employee records carry `name`. Remove once apps/api stops importing it. */
export function fullName(e: { first_name: string; last_name: string }): string {
  return `${e.first_name} ${e.last_name}`.trim()
}

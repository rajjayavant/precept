// Pure domain logic. No Cloudflare, Next.js or DB imports belong here:
// this package must run unchanged in Workers, Bun, Node and the browser.

export interface EmployeeName {
  first_name: string;
  last_name: string;
}

/** Display name for an employee, e.g. "Ada Lovelace". */
export function fullName(e: EmployeeName): string {
  return `${e.first_name} ${e.last_name}`.trim();
}

import type { Employee } from '@hr/core'
import { Badge } from '@/components/ui/badge'

/** Employment status on the shown date, in words (never colour alone). */
export function StatusBadge({ status, employed }: { status: Employee['status']; employed: boolean }) {
  if (employed) return <Badge variant="success">Active</Badge>
  if (status === 'pre_hire') return <Badge variant="warn">Starting soon</Badge>
  if (status === 'on_leave') return <Badge variant="outline">On leave</Badge>
  return <Badge variant="outline">Not employed</Badge>
}

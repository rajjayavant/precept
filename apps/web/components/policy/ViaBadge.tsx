import type { ResolvedPolicy } from '@hr/core'
import { Badge } from '@/components/ui/badge'

const VIA = {
  rule: { label: 'Rule', variant: 'blue' },
  override: { label: 'Manual override', variant: 'red' },
  default: { label: 'Default', variant: 'outline' },
} as const

export function ViaBadge({ via }: { via: ResolvedPolicy['via'] }) {
  return <Badge variant={VIA[via].variant}>{VIA[via].label}</Badge>
}

import type { Employee, ResolvedPolicy } from '@hr/core'
import { STATUS_LABEL, VIA_LABEL } from '../lib/format'

export function ViaBadge({ via }: { via: ResolvedPolicy['via'] }) {
  return <span className={`badge ${via === 'override' ? 'override' : via === 'rule' ? 'rule' : ''}`}>{VIA_LABEL[via]}</span>
}

export function StatusBadge({ status, employed }: { status: Employee['status']; employed: boolean }) {
  const tone = employed ? 'ok' : status === 'pre_hire' ? 'warn' : status === 'terminated' ? 'danger' : ''
  return <span className={`badge ${tone}`}>{employed && status === 'pre_hire' ? 'Active' : STATUS_LABEL[status]}</span>
}

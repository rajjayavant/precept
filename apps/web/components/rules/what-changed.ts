import { formatDate } from '@/lib/format'
import type { RuleVersionView } from '@/lib/types'

/** "Priority 20 → 10; condition: Tenure (years) is at least 3 → Tenure (years) is at least 2" */
export function whatChanged(prev: RuleVersionView | undefined, cur: RuleVersionView): string {
  if (!prev) return 'First version.'
  const parts: string[] = []
  if (prev.policyName !== cur.policyName) parts.push(`policy ${prev.policyName} → ${cur.policyName}`)
  if (prev.conditionText !== cur.conditionText) parts.push(`who: ${prev.conditionText} → ${cur.conditionText}`)
  if (prev.priority !== cur.priority) parts.push(`priority ${prev.priority} → ${cur.priority}`)
  if (prev.effect !== cur.effect) parts.push(cur.effect === 'exclude' ? 'now takes the policy away' : 'now gives the policy')
  if (prev.isOverride !== cur.isOverride) parts.push(cur.isOverride ? 'now a manual override' : 'no longer a manual override')
  if (prev.name !== cur.name) parts.push(`renamed from “${prev.name}”`)
  if (cur.validTo && prev.validTo !== cur.validTo) parts.push(`ends ${formatDate(cur.validTo)}`)
  if (parts.length === 0) return 'Same settings, new start date.'
  const text = parts.join('; ')
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`
}

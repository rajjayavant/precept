// Tenure thresholds: at how many whole years/days a tenure comparison can flip.
import type { Operator } from '../types/condition'

/**
 * The tenure values N at which `tenure <op> value` changes truth as tenure grows by one.
 * Tenure is a whole number, so `gte 2.5` flips at 3 and `gt 2` flips at 3.
 */
export function tenureCrossings(op: Operator, value: number): number[] {
  if (!Number.isFinite(value)) return []
  switch (op) {
    case 'gte': case 'lt': return [Math.ceil(value)]
    case 'gt': case 'lte': return [Math.floor(value) + 1]
    case 'eq': case 'neq': return Number.isInteger(value) ? [value, value + 1] : []
    default: return []
  }
}

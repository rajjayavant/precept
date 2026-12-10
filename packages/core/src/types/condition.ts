import type { Id } from './domain'

export type Operator =
  | 'eq' | 'neq' | 'in' | 'notIn'
  | 'gt' | 'gte' | 'lt' | 'lte' // numbers, dates, ranked choices (level)
  | 'isEmpty' | 'isNotEmpty'

export interface AttributeCondition { attribute: string; operator: Operator; value?: unknown }

export type Condition =
  | { all: Condition[] } // AND; empty array = everyone
  | { any: Condition[] } // OR; empty array = no one
  | { not: Condition }
  | AttributeCondition
  | { inGroup: Id }
  | { employeeIn: Id[] } // used by manual overrides

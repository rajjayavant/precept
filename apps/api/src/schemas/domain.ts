// zod schemas mirroring the core domain types. Output types are checked against core below.
import type { Condition, Employee, Group, Policy, Rule } from '@hr/core'
import { z } from 'zod'
import { id, isoDate } from './common'

const OPERATORS = ['eq', 'neq', 'in', 'notIn', 'gt', 'gte', 'lt', 'lte', 'isEmpty', 'isNotEmpty'] as const

export const conditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z.strictObject({ all: z.array(conditionSchema) }),
    z.strictObject({ any: z.array(conditionSchema) }),
    z.strictObject({ not: conditionSchema }),
    z.strictObject({ attribute: z.string().min(1), operator: z.enum(OPERATORS), value: z.unknown().optional() }),
    z.strictObject({ inGroup: id }),
    z.strictObject({ employeeIn: z.array(id) }),
  ]),
)

const nullableText = z.string().nullable()

/** Field types only. Defaults are applied by employeeSchema, never by the partial update. */
const fieldTypes = {
  name: z.string().min(1), email: z.string().email(), joinDate: isoDate, exitDate: isoDate.nullable(),
  status: z.enum(['pre_hire', 'active', 'on_leave', 'terminated']), title: z.string().min(1), level: z.string().min(1),
  department: z.string().min(1), employmentType: z.enum(['full_time', 'part_time', 'contractor']),
  payType: z.enum(['hourly', 'salaried']), legalEntity: z.string().min(1), managerId: id.nullable(),
  workCountry: z.string().length(2), workState: nullableText, workCity: nullableText,
  workArrangement: z.enum(['onsite', 'hybrid', 'remote']), homeCountry: z.string().length(2), homeState: nullableText,
  custom: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
  changeNote: nullableText,
}

export const employeeFields = {
  ...fieldTypes,
  exitDate: fieldTypes.exitDate.default(null), managerId: fieldTypes.managerId.default(null),
  workState: nullableText.default(null), workCity: nullableText.default(null), homeState: nullableText.default(null),
  custom: fieldTypes.custom.default({}), changeNote: nullableText.default(null),
}

export const employeeSchema = z.strictObject({
  employeeId: id, validFrom: isoDate, validTo: isoDate.nullable().default(null), ...employeeFields,
})

/** Partial update: only the fields being changed. Omitted fields stay omitted (no defaults). */
export const employeeChangesSchema = z.strictObject(
  Object.fromEntries(Object.entries(fieldTypes).map(([k, v]) => [k, v.optional()])) as {
    [K in keyof typeof fieldTypes]: z.ZodOptional<(typeof fieldTypes)[K]>
  },
).refine((o) => Object.keys(o).length > 0, 'Change at least one field')

const ruleKey = id.regex(/^[a-z0-9_]+$/, 'Use lowercase letters, digits and underscores')
const ruleFields = {
  ruleKey,
  name: z.string().min(1), policyId: id, condition: conditionSchema,
  effect: z.enum(['include', 'exclude']).default('include'), priority: z.number().int(),
  isOverride: z.boolean().default(false), validFrom: isoDate, validTo: isoDate.nullable().default(null),
  status: z.enum(['draft', 'active']).default('active'),
}

/**
 * POST /rules: the server assigns ruleId, version, createdBy and createdAt. Without ruleKey it is
 * a new rule (the server generates the key); with one, the next version of that rule.
 */
export const ruleInputSchema = z.strictObject({ ...ruleFields, ruleKey: ruleKey.optional() })

export const ruleSchema = z.strictObject({
  ...ruleFields, ruleId: id, version: z.number().int().positive(), createdBy: id, createdAt: z.string(),
})

const groupFields = {
  validFrom: isoDate, validTo: isoDate.nullable().default(null), name: z.string().min(1), description: nullableText.default(null),
  condition: conditionSchema.nullable().default(null),
}
const groupId = id.regex(/^[a-z0-9_-]+$/, 'Use lowercase letters, digits, dashes and underscores')

export const groupSchema = z.strictObject({ groupId, ...groupFields })

/** POST /groups: without groupId the server creates a new group; with one, a new record of it. */
export const groupInputSchema = z.strictObject({ groupId: groupId.optional(), ...groupFields })

// Compile-time checks that the schemas produce the core types.
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
const checks: [Equal<z.output<typeof employeeSchema>, Employee>, Equal<z.output<typeof ruleSchema>, Rule>, Equal<z.output<typeof groupSchema>, Group>] = [true, true, true]
void checks

const settingValue = z.union([z.string(), z.number(), z.boolean(), z.null()])
export const policyFields = {
  categoryKey: id, name: z.string().trim().min(1).max(120), description: z.string().max(1000).nullable().default(null),
  settings: z.record(z.string().min(1).max(60), settingValue).default({}), active: z.boolean().default(true),
}
export const policySchema = z.strictObject({ policyId: id, ...policyFields })
export const policyPatchSchema = z.strictObject({
  name: policyFields.name.optional(), description: z.string().max(1000).nullable().optional(),
  settings: z.record(z.string().min(1).max(60), settingValue).optional(), active: z.boolean().optional(),
})
const _policy: z.ZodType<Policy> = policySchema
void _policy

// Request bodies and query strings, one schema per endpoint shape.
import { z } from 'zod'
import { actorId, id, isoDate } from './common'
import { conditionSchema, employeeChangesSchema, employeeSchema, groupInputSchema, groupSchema, policyFields, policyPatchSchema, policySchema, ruleInputSchema, ruleSchema } from './domain'

const ids = z.array(id).default([])

export const changeSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('employee_added'), employee: employeeSchema }),
  z.strictObject({ type: z.literal('employee_updated'), employeeId: id, changes: employeeChangesSchema, effectiveFrom: isoDate }),
  z.strictObject({ type: z.literal('rule_saved'), rule: ruleSchema }),
  z.strictObject({ type: z.literal('rule_ended'), ruleKey: id, effectiveFrom: isoDate }),
  z.strictObject({ type: z.literal('rule_draft_discarded'), ruleKey: id, effectiveFrom: isoDate }),
  z.strictObject({
    type: z.literal('rules_reordered'), categoryKey: id, isOverride: z.boolean(), order: z.array(id).min(1),
    effectiveFrom: isoDate, actorId: id.optional(), at: z.string().optional(),
  }),
  z.strictObject({ type: z.literal('group_saved'), group: groupSchema, include: z.array(id).optional(), exclude: z.array(id).optional(), actorId: id.optional() }),
  z.strictObject({ type: z.literal('policy_saved'), policy: policySchema, effectiveFrom: isoDate }),
  z.strictObject({ type: z.literal('category_updated'), categoryKey: id, defaultPolicyId: id.nullable(), required: z.boolean(), effectiveFrom: isoDate }),
  z.strictObject({ type: z.literal('group_picks_changed'), groupId: id, include: ids, exclude: ids, remove: ids, effectiveFrom: isoDate, actorId }),
])

export const previewBody = z.strictObject({ change: changeSchema })
export const resolveBody = z.strictObject({ employeeIds: z.array(id).min(1).max(500), date: isoDate.optional() })
export const addEmployeeBody = z.strictObject({ employee: employeeSchema, actorId })
export const updateEmployeeBody = z.strictObject({ changes: employeeChangesSchema, effectiveFrom: isoDate, actorId })
export const saveRuleBody = z.strictObject({ rule: ruleInputSchema, actorId })
export const reorderBody = z.strictObject({ categoryKey: id, isOverride: z.boolean().default(false), order: z.array(id).min(1), effectiveFrom: isoDate, actorId })
export const createPolicyBody = z.strictObject({ policy: z.strictObject(policyFields), effectiveFrom: isoDate.optional(), actorId })
export const updatePolicyBody = policyPatchSchema.extend({ effectiveFrom: isoDate.optional(), actorId })
export const updateCategoryBody = z.strictObject({ defaultPolicyId: id.nullable().optional(), required: z.boolean().optional(), effectiveFrom: isoDate.optional(), actorId })
export const actorBody = z.strictObject({ actorId })
export const endRuleBody = z.strictObject({ effectiveFrom: isoDate, actorId })
export const saveGroupBody = z.strictObject({ group: groupInputSchema, include: ids, exclude: ids, actorId })
export const picksBody = z.strictObject({ include: ids, exclude: ids, remove: ids, effectiveFrom: isoDate, actorId })
export const reconcileBody = z.strictObject({ from: isoDate, to: isoDate }).refine((b) => b.from <= b.to, '"from" must not be after "to"')
export const rulesQuery = z.object({ category: z.string().optional() })
export const changesQuery = z.object({
  objectType: z.enum(['employee', 'group', 'group_pick', 'policy', 'rule', 'assignment']).optional(),
  objectId: id.optional(),
  actorId: id.optional(),
  employeeId: id.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})
export { conditionSchema }

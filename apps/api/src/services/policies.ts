// Policy and category writes, all through the single write path (applyAndReconcile).
import type { ISODate, Id, Policy } from '@hr/core'
import { newId } from '@hr/db'
import { badRequest, notFound } from '../lib/errors'
import type { ChangeService } from './changes'
import type { DatasetService } from './dataset'

type PolicyInput = Omit<Policy, 'policyId'>
type PolicyPatch = Partial<Pick<Policy, 'name' | 'description' | 'settings' | 'active'>>

export function policyService({ changes, dataset, today }: { changes: ChangeService; dataset: DatasetService; today: () => ISODate }) {
  /**
   * Policies and categories are not dated records, so a change can't be scheduled: it applies
   * now, and stored assignments are rebuilt from the effective date (today unless back-dated).
   */
  const effective = (date: ISODate | undefined) => {
    const d = date ?? today()
    if (d > today()) throw badRequest('Policy and category changes apply from today; they cannot be scheduled for a later date', [{ field: 'effectiveFrom', message: 'Choose today or an earlier date' }])
    return d
  }
  return {
    createPolicy: (input: PolicyInput, effectiveFrom: ISODate | undefined, actorId: Id) =>
      changes.applyAndReconcile({ type: 'policy_saved', policy: { policyId: newId('pol'), ...input }, effectiveFrom: effective(effectiveFrom) }, actorId),

    async updatePolicy(policyId: Id, patch: PolicyPatch, effectiveFrom: ISODate | undefined, actorId: Id) {
      const current = (await dataset.load()).policies.find((p) => p.policyId === policyId)
      if (!current) throw notFound(`Policy "${policyId}" not found`)
      return changes.applyAndReconcile({ type: 'policy_saved', policy: { ...current, ...patch }, effectiveFrom: effective(effectiveFrom) }, actorId)
    },

    async updateCategory(categoryKey: string, patch: { defaultPolicyId?: Id | null; required?: boolean }, effectiveFrom: ISODate | undefined, actorId: Id) {
      const current = (await dataset.load()).categories.find((c) => c.categoryKey === categoryKey)
      if (!current) throw notFound(`Category "${categoryKey}" not found`)
      return changes.applyAndReconcile({
        type: 'category_updated', categoryKey,
        defaultPolicyId: patch.defaultPolicyId === undefined ? current.defaultPolicyId : patch.defaultPolicyId,
        required: patch.required ?? current.required, effectiveFrom: effective(effectiveFrom),
      }, actorId)
    },
  }
}
export type PolicyService = ReturnType<typeof policyService>

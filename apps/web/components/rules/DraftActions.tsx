'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { PreviewApplyDialog } from '@/components/changes/PreviewApplyDialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import { savedToast } from '@/lib/saved'
import type { RuleInput, RuleView } from '@/lib/types'

/** Activate a draft (preview first) or discard it (nothing changes for anyone, so a plain confirm). */
export function DraftActions({ draft, names, size }: { draft: RuleView; names: Record<string, string>; size?: 'sm' }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const input: RuleInput = {
    ruleKey: draft.ruleKey, name: draft.name, policyId: draft.policyId, condition: draft.condition, effect: draft.effect,
    priority: draft.priority, isOverride: draft.isOverride, validFrom: draft.validFrom, validTo: draft.validTo, status: 'active',
  }
  const asRule = { ...input, ruleKey: draft.ruleKey, ruleId: draft.ruleId, version: draft.version, createdBy: draft.createdBy, createdAt: draft.createdAt }
  const discard = async () => {
    setBusy(true)
    try { await api.discardDraft(draft.ruleKey); toast.success('Draft discarded'); router.refresh() } catch (e) { toast.error(errorMessage(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PreviewApplyDialog
        trigger={<Button size={size}>Activate draft</Button>}
        title={`Activate version ${draft.version}`}
        description={`The draft becomes the rule from ${draft.validFrom}. Preview who gains or loses ${draft.policyName}.`}
        inputsKey="draft"
        onPreview={() => api.preview({ type: 'rule_saved', rule: asRule })}
        onApply={() => api.saveRule(input)}
        onDone={(r) => { savedToast(r, 'Draft activated'); router.refresh() }}
        applyLabel="Activate"
        names={names}
      >
        <p className="text-caption text-fg-2">Who: {draft.conditionText}</p>
      </PreviewApplyDialog>
      <Dialog>
        <DialogTrigger asChild><Button variant="ghost" size={size}>Discard draft</Button></DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-section">Discard the draft?</DialogTitle>
            <DialogDescription>The draft was never in effect, so nobody&apos;s policies change. This is recorded in the activity log.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Keep it</Button></DialogClose>
            <Button variant="destructive" disabled={busy} onClick={discard}>Discard draft</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

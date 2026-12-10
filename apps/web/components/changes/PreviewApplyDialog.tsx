'use client'
import type { AssignmentDiff } from '@hr/core'
import { TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { DiffList } from '@/components/diff/DiffList'
import { LiveStatus } from '@/components/form/ErrorSummary'
import { Button } from '@/components/ui/button'
import { TourGuard } from '@/components/tour/TourGuard'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { errorMessage, fieldErrors } from '@/lib/errors'
import type { WriteResult } from '@/lib/types'

interface Props {
  trigger: ReactNode
  title: string
  description: string
  /** The form fields. */
  children: ReactNode
  /** Changes whenever the inputs change, so an old preview can't be applied. */
  inputsKey: string
  onPreview: () => Promise<AssignmentDiff[]>
  onApply: () => Promise<WriteResult>
  onDone: (result: WriteResult) => void
  applyLabel: string
  destructive?: boolean
  warning?: string
  names?: Record<string, string>
  /** Client-side checks before calling the API; return a message to stop. */
  check?: () => string | null
}

/** Fields → Preview impact → Apply. Apply only becomes available once the current inputs are previewed. */
export function PreviewApplyDialog(p: Props) {
  const [open, setOpen] = useState(false)
  const [diffs, setDiffs] = useState<{ key: string; list: AssignmentDiff[] } | null>(null)
  const [status, setStatus] = useState<{ message: string; errors: string[] } | null>(null)
  const [busy, setBusy] = useState(false)
  const current = diffs?.key === p.inputsKey ? diffs.list : null

  async function run(fn: () => Promise<void>) {
    const stop = p.check?.()
    if (stop) { setStatus({ message: stop, errors: [stop] }); return }
    setBusy(true); setStatus(null)
    try { await fn() } catch (e) {
      setStatus({ message: errorMessage(e), errors: Object.values(fieldErrors(e)) })
    } finally { setBusy(false) }
  }
  const preview = () => run(async () => {
    const list = await p.onPreview()
    setDiffs({ key: p.inputsKey, list })
    setStatus({ message: `Preview ready: ${list.length} ${list.length === 1 ? 'person' : 'people'} affected.`, errors: [] })
  })
  const apply = () => run(async () => {
    const result = await p.onApply()
    setOpen(false); setDiffs(null)
    p.onDone(result)
  })

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setDiffs(null); setStatus(null) } }}>
      <DialogTrigger asChild>{p.trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] gap-0 overflow-hidden p-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-full max-sm:rounded-none sm:max-w-xl">
        <DialogHeader className="border-b border-subtle p-5">
          <DialogTitle className="text-section">{p.title}</DialogTitle>
          <DialogDescription>{p.description}</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] max-sm:max-h-none max-sm:flex-1">
          <div className="space-y-4 p-5">
            {p.children}
            {p.warning && (
              <p className="flex items-start gap-2 rounded-md bg-warn/12 p-3 text-caption text-fg">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />{p.warning}
              </p>
            )}
            <LiveStatus message={status?.message} errors={status?.errors} />
            {current && (
              <section aria-label="Preview" className="rounded-md bg-surface-2 p-4">
                <DiffList diffs={current} names={p.names} headingLevel={4} />
              </section>
            )}
          </div>
        </ScrollArea>
        <DialogFooter className="border-t border-subtle p-4">
          <Button type="button" variant="ghost" disabled={busy} onClick={preview}>Preview impact</Button>
          <TourGuard><Button type="button" variant={p.destructive ? 'destructive' : 'default'} disabled={busy || !current} onClick={apply}
            aria-describedby={current ? undefined : 'apply-needs-preview'}>
            {p.applyLabel}
          </Button></TourGuard>
          {!current && <span id="apply-needs-preview" className="sr-only">Preview the impact first.</span>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

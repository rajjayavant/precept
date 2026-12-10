'use client'
import { Pencil, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Field } from '@/components/form/Field'
import { SelectField } from '@/components/form/SelectField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/errors'
import type { CategoryView } from '@/lib/types'
import { fromRows, newRow, SettingsEditor, toRows } from './SettingsEditor'

type Existing = CategoryView['policies'][number]
interface Props { categories: CategoryView[]; existing?: Existing; defaultCategory?: string }

/**
 * Create a policy, or edit its name, description and settings. These never change who holds what,
 * so there is no preview: the change is saved and logged. (Turning a policy on or off has its own preview.)
 */
export function PolicyDialog({ categories, existing, defaultCategory }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const start = () => ({ categoryKey: existing?.categoryKey ?? defaultCategory ?? categories[0]?.categoryKey ?? '', name: existing?.name ?? '', description: existing?.description ?? '', rows: existing ? toRows(existing.settings) : [newRow()] })
  const [v, setV] = useState(start)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const idp = existing ? `edit-${existing.policyId}` : 'new-policy'
  const save = async () => {
    const { settings, error: settingsError } = fromRows(v.rows)
    if (!v.name.trim()) { setError('Give the policy a name.'); return }
    if (settingsError) { setError(settingsError); return }
    setBusy(true); setError(null)
    try {
      const description = v.description.trim() || null
      if (existing) await api.updatePolicy(existing.policyId, { name: v.name.trim(), description, settings })
      else await api.createPolicy({ categoryKey: v.categoryKey, name: v.name.trim(), description, settings, active: true })
      toast.success(existing ? 'Policy saved. Nobody’s policies changed.' : 'Policy added. Add a rule or make it a default to give it to people.')
      setOpen(false); router.refresh()
    } catch (e) { setError(errorMessage(e)) } finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { setV(start()); setError(null) } }}>
      <DialogTrigger asChild>
        {existing
          ? <Button variant="ghost" size="sm" aria-label={`Edit ${existing.name}`}><Pencil aria-hidden />Edit</Button>
          : <Button><Plus aria-hidden />New policy</Button>}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-section">{existing ? `Edit ${existing.name}` : 'New policy'}</DialogTitle>
          <DialogDescription>{existing ? 'Names, descriptions and settings don’t change who holds the policy.' : 'A new policy is given to nobody until a rule or a category default uses it.'}</DialogDescription>
        </DialogHeader>
        <form id={`${idp}-form`} className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
          {!existing && (
            <Field id={`${idp}-category`} label="Category">
              <SelectField id={`${idp}-category`} value={v.categoryKey} onChange={(categoryKey) => setV({ ...v, categoryKey })}
                options={categories.map((c) => ({ value: c.categoryKey, label: c.label }))} />
            </Field>
          )}
          <Field id={`${idp}-name`} label="Name"><Input id={`${idp}-name`} value={v.name} aria-required onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
          <Field id={`${idp}-description`} label="Description (optional)">
            <Input id={`${idp}-description`} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
          </Field>
          <SettingsEditor rows={v.rows} onChange={(rows) => setV({ ...v, rows })} idPrefix={idp} />
          <div aria-live="polite">{error && <p className="text-caption text-danger">{error}</p>}</div>
        </form>
        <DialogFooter>
          <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
          <Button type="submit" form={`${idp}-form`} disabled={busy}>{existing ? 'Save policy' : 'Add policy'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

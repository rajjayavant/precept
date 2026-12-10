import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/** ids for aria-describedby: `${id}-hint`, `${id}-error`. */
export const describedBy = (id: string, error?: string | null, hint?: string) =>
  [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined

/** A visible label, the control, an optional hint, and an error linked by id. */
export function Field({ id, label, hint, error, children, className }: { id: string; label: string; hint?: string; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <Label id={`${id}-label`} htmlFor={id} className="text-caption font-medium text-fg-2">{label}</Label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-caption text-fg-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-caption text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />{error}
        </p>
      )}
    </div>
  )
}

/** A titled group of fields. */
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-surface-1 p-5 lg:p-6">
      <h2 className="text-section">{title}</h2>
      {description && <p className="mt-0.5 text-caption text-fg-muted">{description}</p>}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

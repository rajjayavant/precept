'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { DateInput } from '@/components/form/DateInput'

/** Pages that read ?date=: the employee and group lists, and one employee or group. */
const supports = (path: string) => path === '/employees' || path === '/groups' || /^\/(employees|groups)\/(?!new$)[^/]+$/.test(path)

export function AsOfDatePicker({ today, id = 'as-of', className }: { today: string; id?: string; className?: string }) {
  const path = usePathname()
  const params = useSearchParams()
  const router = useRouter()
  if (!supports(path)) return null
  const date = params.get('date') || today
  const go = (iso: string) => {
    const next = new URLSearchParams(params.toString())
    if (iso === today) next.delete('date')
    else next.set('date', iso)
    const qs = next.toString()
    router.push(qs ? `${path}?${qs}` : path)
  }
  return (
    <div className={className ?? 'flex items-center gap-2'}>
      <label htmlFor={id} className="shrink-0 text-caption text-fg-muted">As of</label>
      <DateInput id={id} value={date} onChange={go} className="w-[11.5rem]" calendarLabel="Open calendar for the as-of date" />
      {date !== today && (
        <button type="button" onClick={() => go(today)} className="hidden min-h-6 text-caption text-blue hover:underline lg:block">
          Today
        </button>
      )}
    </div>
  )
}

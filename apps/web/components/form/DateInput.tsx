'use client'
import { CalendarDays } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

const ISO = /^\d{4}-\d{2}-\d{2}$/
const toDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1) }
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const isIsoDate = (v: string) => ISO.test(v) && toIso(toDate(v)) === v

interface Props {
  id: string
  value: string
  onChange: (iso: string) => void
  /** Allow clearing (empty string) for optional dates. */
  optional?: boolean
  invalid?: boolean
  describedBy?: string
  className?: string
  calendarLabel?: string
}

/** Type YYYY-MM-DD or pick from the calendar. Calls onChange only with valid dates (or '' if optional). */
export function DateInput({ id, value, onChange, optional, invalid, describedBy, className, calendarLabel = 'Choose date from calendar' }: Props) {
  const [text, setText] = useState(value)
  const [open, setOpen] = useState(false)
  useEffect(() => setText(value), [value])
  const bad = text !== '' ? !isIsoDate(text) : !optional

  const edit = (next: string) => {
    setText(next)
    if (isIsoDate(next) || (optional && next === '')) onChange(next)
  }
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Input
        id={id}
        value={text}
        inputMode="numeric"
        placeholder="YYYY-MM-DD"
        autoComplete="off"
        aria-invalid={invalid || bad || undefined}
        aria-describedby={describedBy}
        className="font-mono text-[13px] tabular-nums"
        onChange={(e) => edit(e.target.value)}
        onBlur={() => { if (bad) setText(value) }}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="secondary" size="icon" aria-label={calendarLabel}>
            <CalendarDays aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            selected={isIsoDate(value) ? toDate(value) : undefined}
            defaultMonth={isIsoDate(value) ? toDate(value) : undefined}
            onSelect={(d) => { if (d) { edit(toIso(d)); setOpen(false) } }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

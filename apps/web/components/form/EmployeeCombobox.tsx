'use client'
import { Check, ChevronsUpDown, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { Person } from '@/lib/types'

interface Props {
  id: string
  people: Person[]
  value: string[]
  onChange: (ids: string[]) => void
  multiple?: boolean
  noneLabel?: string
  describedBy?: string
  invalid?: boolean
  /** id of the visible label; the name becomes label + current value. */
  labelledBy?: string
}

/** Searchable person picker. Single (manager) or multiple (specific people). */
export function EmployeeCombobox({ id, people, value, onChange, multiple, noneLabel = 'Nobody', describedBy, invalid, labelledBy }: Props) {
  const [open, setOpen] = useState(false)
  const name = (pid: string) => people.find((p) => p.employeeId === pid)?.name ?? pid
  const toggle = (pid: string) => {
    if (!multiple) { onChange(value[0] === pid ? [] : [pid]); setOpen(false); return }
    onChange(value.includes(pid) ? value.filter((v) => v !== pid) : [...value, pid])
  }
  const summary = value.length === 0 ? noneLabel : multiple ? `${value.length} selected` : name(value[0] ?? '')
  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="secondary" role="combobox" aria-expanded={open} aria-describedby={describedBy} aria-invalid={invalid || undefined}
            aria-labelledby={labelledBy ? `${labelledBy} ${id}-value` : undefined}
            className="h-9 w-full justify-between px-3 font-normal">
            <span id={`${id}-value`} className={value.length === 0 ? 'truncate text-placeholder' : 'truncate'}>{summary}</span>
            <ChevronsUpDown aria-hidden className="text-fg-muted" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-60 p-0" align="start">
          <Command label="Find a person">
            <CommandInput placeholder="Type a name…" />
            <CommandList>
              <CommandEmpty>No one by that name.</CommandEmpty>
              <CommandGroup>
                {people.map((p) => (
                  <CommandItem key={p.employeeId} value={p.name} onSelect={() => toggle(p.employeeId)} className="min-h-9">
                    <Check aria-hidden className={value.includes(p.employeeId) ? 'opacity-100' : 'opacity-0'} />
                    <span className="flex-1">{p.name}</span>
                    {!p.employed && <span className="text-caption text-fg-muted">not employed today</span>}
                    <span className="sr-only">{value.includes(p.employeeId) ? ', selected' : ''}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {multiple && value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected people">
          {value.map((pid) => (
            <li key={pid} className="inline-flex items-center gap-1 rounded-full border border-control/60 bg-surface-2 py-0.5 pr-0.5 pl-3 text-caption">
              {name(pid)}
              <Button type="button" variant="ghost" size="icon-xs" className="rounded-full" aria-label={`Remove ${name(pid)}`} onClick={() => toggle(pid)}>
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

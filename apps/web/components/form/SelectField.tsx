'use client'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export interface Option { value: string; label: string }

/** shadcn Select with a labelled trigger. An empty value shows the placeholder. */
export function SelectField({ id, value, onChange, options, placeholder, describedBy, invalid }: {
  id: string; value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string; describedBy?: string; invalid?: boolean
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="h-9 w-full" aria-describedby={describedBy} aria-invalid={invalid || undefined}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

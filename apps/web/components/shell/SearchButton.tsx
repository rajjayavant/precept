'use client'
import { Search } from 'lucide-react'
import { Shortcut } from '@/components/brand/Keycap'
import { Button } from '@/components/ui/button'
import { usePalette } from './palette-context'

/** Opens the command palette for mouse users; shows the ⌘K keycaps. */
export function SearchButton() {
  const { setOpen } = usePalette()
  return (
    <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-keyshortcuts="Meta+K Control+K" className="gap-2">
      <Search aria-hidden />
      <span className="max-sm:sr-only text-fg-muted">Search</span>
      <span className="sr-only"> (Command K)</span>
      <span aria-hidden className="hidden sm:inline-flex"><Shortcut keys={['⌘', 'K']} /></span>
    </Button>
  )
}

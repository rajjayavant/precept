'use client'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface PaletteState { open: boolean; setOpen: (open: boolean) => void }
const PaletteContext = createContext<PaletteState>({ open: false, setOpen: () => {} })

export const usePalette = () => useContext(PaletteContext)

/** Owns the command palette's open state and the global ⌘K / Ctrl+K shortcut. */
export function PaletteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return <PaletteContext.Provider value={{ open, setOpen }}>{children}</PaletteContext.Provider>
}

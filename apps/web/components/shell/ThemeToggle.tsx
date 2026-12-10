'use client'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/lib/theme'

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const [theme, setTheme] = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`
  return (
    <Button variant="ghost" size={withLabel ? 'sm' : 'icon-sm'} onClick={() => setTheme(next)} aria-label={withLabel ? undefined : label} title={label}>
      {theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
      {withLabel && <span>{next === 'light' ? 'Light theme' : 'Dark theme'}</span>}
    </Button>
  )
}

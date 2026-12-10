import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A keyboard key: mono, surface-2, control border, a faint inner highlight along the bottom. */
export function Keycap({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-control bg-surface-2 px-1.5',
        'font-mono text-[12px] leading-none font-medium text-fg-2 shadow-[inset_0_-1px_0_var(--border)]',
        className,
      )}
    >
      {children}
    </kbd>
  )
}

/** "⌘ K" etc. Screen readers get the spoken form from `label`. */
export function Shortcut({ keys, label, className }: { keys: string[]; label?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={label} role={label ? 'img' : undefined}>
      {keys.map((k) => <Keycap key={k}>{k}</Keycap>)}
    </span>
  )
}

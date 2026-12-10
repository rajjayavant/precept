import { cn } from '@/lib/utils'

/** "Precept" in Inter SemiBold with ss03, -0.02em. Hidden from screen readers next to the logo (its alt says it). */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('truncate text-[16px] font-semibold tracking-[-0.02em] text-fg [font-feature-settings:"calt","kern","liga","ss03"]', className)}>
      Precept
    </span>
  )
}

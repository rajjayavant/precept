import { cn } from '@/lib/utils'

/** Small red square with diagonal stripes. Decorative. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block size-5 shrink-0 rounded-[5px] bg-red', className)}
      style={{ backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 3px, color-mix(in srgb, var(--bg) 55%, transparent) 3px 5px)' }}
    />
  )
}

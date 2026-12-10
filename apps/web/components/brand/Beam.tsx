'use client'
import type { ReactNode } from 'react'
import { BorderBeam } from '@/components/ui/border-beam'
import { usePrefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** A card edge with the animated beam; with reduced motion, a static 1px accent border instead. */
export function Beam({ children, className, tourTarget, tourReady }: { children: ReactNode; className?: string; tourTarget?: string; tourReady?: boolean }) {
  const reduced = usePrefersReducedMotion()
  return (
    <div className={cn('relative rounded-xl border', reduced ? 'border-blue' : 'border-border', className)} data-tour={tourTarget} data-tour-ready={tourReady ? '' : undefined}>
      {children}
      {!reduced && <BorderBeam />}
    </div>
  )
}

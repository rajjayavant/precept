'use client'
import dynamic from 'next/dynamic'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// Lazy, client-only: the CSS fallback paints first and stays if WebGL is unavailable.
const GrainShader = dynamic(() => import('./GrainShader'), { ssr: false, loading: () => null })

/** Grainy gradient atmosphere. Decorative only: text goes on a solid surface placed over it. */
export function GrainLayer({ shape, className }: { shape?: 'wave' | 'blob' | 'corners'; className?: string }) {
  return (
    <div aria-hidden className={cn('grain-fallback pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <GrainShader shape={shape} />
    </div>
  )
}

/**
 * A page header card: the grain lives inside the card's top (clipped by its 16px corners), and the
 * title block sits below it on solid surface-1, so text never touches the gradient. Same width as the
 * content under it.
 */
export function GrainBand({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-xl border bg-surface-1', className)}>
      <div className="relative h-20 sm:h-24">
        <GrainLayer />
      </div>
      <div className="p-5 lg:p-6">{children}</div>
    </div>
  )
}

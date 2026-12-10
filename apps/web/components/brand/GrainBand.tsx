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

/** A rounded band (about 160px) behind a page's solid title block. */
export function GrainBand({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('relative', className)}>
      <div className="relative h-40 overflow-hidden rounded-xl border">
        <GrainLayer />
      </div>
      <div className="relative -mt-20 px-3 sm:px-6">{children}</div>
    </div>
  )
}

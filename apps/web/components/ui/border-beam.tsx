// Magic UI's border-beam, ported to CSS (offset-path + keyframes in globals.css) so it needs no
// animation runtime. The beam is a gradient dot travelling the border, clipped to a 1px ring.
import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

interface BorderBeamProps {
  size?: number
  duration?: number
  radius?: number
  borderWidth?: number
  className?: string
}

export function BorderBeam({ size = 80, duration = 8, radius = 12, borderWidth = 1, className }: BorderBeamProps) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]"
      style={{ borderWidth, borderStyle: 'solid' }}
    >
      <div
        className={cn('beam-dot absolute aspect-square bg-linear-to-l from-blue via-red to-transparent', className)}
        style={{ width: size, '--beam-duration': `${duration}s`, '--beam-radius': `${radius}px` } as CSSProperties}
      />
    </div>
  )
}

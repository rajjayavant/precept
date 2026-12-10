'use client'
import { GrainGradient } from '@paper-design/shaders-react'
import { useRef } from 'react'
import { GRAIN_BACKDROP, GRAIN_COLORS } from '@/lib/brand'
import { useInView, usePageVisible, usePrefersReducedMotion } from '@/lib/motion'


/** The animated Paper Shaders layer. Loaded lazily by GrainBand; frozen when off-screen, hidden or reduced-motion. */
export default function GrainShader({ shape = 'wave' }: { shape?: 'wave' | 'blob' | 'corners' }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref)
  const visible = usePageVisible()
  const reduced = usePrefersReducedMotion()
  const speed = reduced || !inView || !visible ? 0 : 0.18
  return (
    <div ref={ref} className="absolute inset-0">
      <GrainGradient
        style={{ width: '100%', height: '100%' }}
        colorBack={GRAIN_BACKDROP}
        colors={GRAIN_COLORS}
        softness={0.7}
        intensity={0.45}
        noise={0.3}
        shape={shape}
        speed={speed}
        frame={4000}
        maxPixelCount={1600 * 400}
      />
    </div>
  )
}

'use client'
import { GrainGradient } from '@paper-design/shaders-react'
import { useRef } from 'react'
import { GRAIN_BACKDROP, GRAIN_COLORS } from '@/lib/brand'
import { useInView, usePageVisible, usePrefersReducedMotion } from '@/lib/motion'

// Paper Shaders 0.0.84 makes a new noise-texture image on every render and awaits img.decode() without
// a catch; a navigation mid-decode then surfaces as an unhandled "EncodingError: The source image cannot
// be decoded". Harmless (the shader still draws), so swallow exactly that error, once per page.
if (typeof window !== 'undefined' && !('__grainDecodeGuard' in window)) {
  Object.defineProperty(window, '__grainDecodeGuard', { value: true })
  window.addEventListener('unhandledrejection', (e) => {
    if (e.reason instanceof DOMException && e.reason.name === 'EncodingError') e.preventDefault()
  })
}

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

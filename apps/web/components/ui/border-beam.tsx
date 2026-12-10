'use client'
// Magic UI's border-beam idea, drawn as an SVG stroke instead of a moving square. The stroke follows
// the rounded border itself, so the beam keeps a constant speed and shape through the corners.
// pathLength=100 makes the dash lengths a share of the perimeter, whatever the card's size.
import { useId, type CSSProperties } from 'react'

interface BorderBeamProps {
  /** Seconds per lap. */
  duration?: number
  /** Card corner radius in px. */
  radius?: number
  /** Beam length as a share of the perimeter (0 to 100). */
  length?: number
}

// A fading tail: the same head position, longer and fainter layers behind it.
const TAIL = [1, 0.7, 0.45, 0.2] as const

export function BorderBeam({ duration = 8, radius = 12, length = 14 }: BorderBeamProps) {
  const gradient = `beam-${useId().replace(/:/g, '')}`
  return (
    <svg aria-hidden className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--accent-red)' }} />
          <stop offset="1" style={{ stopColor: 'var(--accent-blue)' }} />
        </linearGradient>
      </defs>
      {TAIL.map((opacity, i) => {
        const dash = (length * (i + 1)) / TAIL.length
        return (
          <rect
            key={opacity}
            className="beam-trail"
            x="0.5" y="0.5" rx={radius - 0.5}
            pathLength={100}
            fill="none"
            stroke={`url(#${gradient})`}
            strokeWidth={1}
            // "0, gap, dash, rest": every layer's dash ends at `length`, so all heads line up.
            strokeDasharray={`0 ${length - dash} ${dash} ${100 - length}`}
            style={{ width: 'calc(100% - 1px)', height: 'calc(100% - 1px)', opacity, animationDuration: `${duration}s` } satisfies CSSProperties}
          />
        )
      })}
    </svg>
  )
}

import type { ReactNode } from 'react'
import { GrainLayer } from './GrainBand'

/** Grain tile, one-line headline, one-line explanation, one action. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-xl border p-6 sm:p-10">
      <GrainLayer shape="blob" className="opacity-70" />
      <div className="relative mx-auto max-w-md rounded-xl border bg-surface-1 p-5 text-center">
        <p className="text-section">{title}</p>
        <p className="mt-1 text-caption text-fg-2">{body}</p>
        {action && <div className="mt-4 flex justify-center">{action}</div>}
      </div>
    </div>
  )
}

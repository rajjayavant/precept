import type { ReactNode } from 'react'
import { GrainLayer } from './GrainBand'

/** One card: a grain strip on top, then a one-line headline, one-line explanation and one action. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-surface-1">
      <div className="relative h-16">
        <GrainLayer shape="blob" className="opacity-70" />
      </div>
      <div className="mx-auto max-w-md p-5 text-center lg:p-6">
        <p className="text-section">{title}</p>
        <p className="mt-1 text-caption text-fg-2">{body}</p>
        {action && <div className="mt-4 flex justify-center">{action}</div>}
      </div>
    </div>
  )
}

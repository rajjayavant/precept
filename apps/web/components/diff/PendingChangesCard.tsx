import type { ReactNode } from 'react'
import { Beam } from '@/components/brand/Beam'
import { TOUR_TARGETS } from '@/lib/tour/targets'

/** The sticky summary beside a form: what you changed and what it will do. Has the border beam. */
/** `ready` marks that a preview result is showing (the guided tour waits for it). */
export function PendingChangesCard({ title = 'Pending changes', children, ready }: { title?: string; children: ReactNode; ready?: boolean }) {
  return (
    <aside aria-labelledby="pending-title" className="lg:sticky lg:top-[calc(var(--topbar-h)+1rem)]">
      <Beam className="bg-surface-1" tourTarget={TOUR_TARGETS.pendingChanges} tourReady={ready}>
        <div className="space-y-4 p-5">
          <h2 id="pending-title" className="text-section">{title}</h2>
          {children}
        </div>
      </Beam>
    </aside>
  )
}

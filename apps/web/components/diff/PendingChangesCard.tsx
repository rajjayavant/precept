import type { ReactNode } from 'react'
import { Beam } from '@/components/brand/Beam'

/** The sticky summary beside a form: what you changed and what it will do. Has the border beam. */
export function PendingChangesCard({ title = 'Pending changes', children }: { title?: string; children: ReactNode }) {
  return (
    <aside aria-labelledby="pending-title" className="lg:sticky lg:top-[calc(var(--topbar-h)+1rem)]">
      <Beam className="bg-surface-1">
        <div className="space-y-4 p-5">
          <h2 id="pending-title" className="text-section">{title}</h2>
          {children}
        </div>
      </Beam>
    </aside>
  )
}

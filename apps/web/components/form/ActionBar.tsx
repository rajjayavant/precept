import type { ReactNode } from 'react'

/** Sticky footer with the form's actions (primary on the right). Glass: it floats over content. */
export function ActionBar({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-3 mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-subtle bg-canvas/80 px-3 py-3 backdrop-blur-[16px] sm:-mx-4 sm:px-4 lg:mx-0 lg:rounded-xl lg:border lg:px-4">
      {note && <div className="mr-auto min-w-0 text-caption text-fg-muted">{note}</div>}
      {children}
    </div>
  )
}

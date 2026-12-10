import { CircleDot } from 'lucide-react'
import type { ReactNode } from 'react'

export interface TimelineItem { key: string; date: string; title: ReactNode; detail?: ReactNode; link?: ReactNode }

/** A vertical timeline as an ordered list (screen readers announce the count). */
export function ChangeTimeline({ items, empty = 'Nothing has changed yet.' }: { items: TimelineItem[]; empty?: string }) {
  if (items.length === 0) return <p className="text-caption text-fg-muted">{empty}</p>
  return (
    <ol className="relative space-y-1 border-l pl-5">
      {items.map((i) => (
        <li key={i.key} className="relative rounded-lg py-2">
          <CircleDot aria-hidden className="absolute top-3 -left-[27px] size-3.5 bg-canvas text-blue" />
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="font-mono text-caption text-fg-muted">{i.date}</span>
            <span className="text-fg">{i.title}</span>
          </p>
          {i.detail && <div className="mt-0.5 text-caption text-fg-2">{i.detail}</div>}
          {i.link && <div className="mt-1 text-caption">{i.link}</div>}
        </li>
      ))}
    </ol>
  )
}

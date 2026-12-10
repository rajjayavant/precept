import Link from 'next/link'
import { cn } from '@/lib/utils'

/** Link tabs (each is its own URL), styled as a segmented control. */
export function PageTabs({ tabs, label }: { tabs: { href: string; label: string; active: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="mb-4">
      <ul className="inline-flex gap-1 rounded-lg border bg-surface-1 p-1">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={t.active ? 'page' : undefined}
              className={cn('inline-flex h-8 items-center rounded-md px-3 text-caption font-medium transition-colors duration-[120ms]',
                t.active ? 'bg-surface-3 text-fg' : 'text-fg-2 hover:bg-surface-2 hover:text-fg')}>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

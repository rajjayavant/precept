'use client'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Keycap } from '@/components/brand/Keycap'
import { Button } from '@/components/ui/button'
import { useFlipList, usePrefersReducedMotion } from '@/lib/motion'
import type { RuleView } from '@/lib/types'

interface Props { rules: RuleView[]; onMove: (from: number, to: number) => void }

const focusLater = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus())

/** Reorder mode: Move up / Move down buttons on every row (Alt+↑/↓ also works). Drag is not required. Moves slide into place. */
export function ReorderList({ rules, onMove }: Props) {
  const flip = useFlipList(usePrefersReducedMotion())
  const move = (i: number, to: number, button: 'up' | 'down') => {
    if (to < 0 || to >= rules.length) return
    const key = rules[i]?.ruleKey
    onMove(i, to)
    // Keep focus on the moved rule; at an edge, switch to the button that still works.
    const edge = (button === 'up' && to === 0) || (button === 'down' && to === rules.length - 1)
    focusLater(`move-${edge ? (button === 'up' ? 'down' : 'up') : button}-${key}`)
  }
  return (
    <ol className="space-y-2" aria-label="New order, highest priority first">
      {rules.map((r, i) => (
        <li key={r.ruleKey} ref={flip(r.ruleKey)} className="relative flex items-center gap-3 rounded-xl border border-blue/40 bg-surface-2 p-3"
          onKeyDown={(e) => {
            if (!e.altKey) return
            if (e.key === 'ArrowUp') { e.preventDefault(); move(i, i - 1, 'up') }
            if (e.key === 'ArrowDown') { e.preventDefault(); move(i, i + 1, 'down') }
          }}>
          <span><span className="sr-only">New priority </span><Keycap className="h-6 min-w-7 text-[13px]">{(i + 1) * 10}</Keycap></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-fg">{r.name}</p>
            <p className="truncate text-caption text-fg-muted">{r.policyName}{r.priority !== (i + 1) * 10 && <> · was <span className="font-mono">{r.priority}</span></>}</p>
          </div>
          <div className="flex gap-1">
            <Button id={`move-up-${r.ruleKey}`} type="button" variant="secondary" size="icon-sm" disabled={i === 0} aria-keyshortcuts="Alt+ArrowUp"
              aria-label={`Move ${r.name} up`} onClick={() => move(i, i - 1, 'up')}><ArrowUp aria-hidden /></Button>
            <Button id={`move-down-${r.ruleKey}`} type="button" variant="secondary" size="icon-sm" disabled={i === rules.length - 1} aria-keyshortcuts="Alt+ArrowDown"
              aria-label={`Move ${r.name} down`} onClick={() => move(i, i + 1, 'down')}><ArrowDown aria-hidden /></Button>
          </div>
        </li>
      ))}
    </ol>
  )
}

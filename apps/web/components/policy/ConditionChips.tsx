import { Fragment } from 'react'
import { cn } from '@/lib/utils'
import { parseCondition, type ConditionNode } from './parse-condition'

function Node({ node, nested }: { node: ConditionNode; nested: boolean }) {
  if (node.kind === 'text') return <span className="rounded-sm bg-surface-2 px-2 py-0.5 text-caption text-fg group-hover/row:bg-surface-3">{node.text}</span>
  if (node.kind === 'leaf') {
    return (
      <span className="inline-flex max-w-full flex-wrap items-baseline gap-x-1.5 rounded-sm bg-surface-2 px-2 py-0.5 text-caption group-hover/row:bg-surface-3">
        <span className="text-fg-2">{node.attribute}</span>
        <span className="font-mono text-[12px] text-fg-muted">{node.operator}</span>
        {node.value && <span className="font-medium break-words text-fg">{node.value}</span>}
      </span>
    )
  }
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1.5', nested && 'rounded-md bg-fg/5 px-1.5 py-1')}>
      {node.negated && <span className="text-micro text-fg-muted">not</span>}
      {node.parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="text-micro text-fg-muted">{node.joiner}</span>}
          <Node node={p} nested />
        </Fragment>
      ))}
    </span>
  )
}

/** conditionText as chips: attribute · operator · value, joined by small "and" / "or" labels. */
export function ConditionChips({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 flex-wrap items-center gap-1.5', className)}>
      <Node node={parseCondition(text)} nested={false} />
    </span>
  )
}

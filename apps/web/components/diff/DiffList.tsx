import type { AssignmentDiff } from '@hr/core'
import { ArrowRight, Minus, Plus, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatDate } from '@/lib/format'

function Group({ label, children }: { label: string; children: ReactNode[] }) {
  if (children.length === 0) return null
  return (
    <div>
      <p className="text-micro text-fg-muted">{label}</p>
      <ul className="mt-1 space-y-1">{children}</ul>
    </div>
  )
}

function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <li className="flex items-start gap-2 text-caption text-fg">{icon}<span className="min-w-0">{children}</span></li>
}

const icon = (Icon: typeof Plus, tone: string) => <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${tone}`} />

/** A preview or saved result, grouped as Switching / Gaining / Losing. Every line is a full sentence. */
export function DiffList({ diffs, focusId, names = {}, headingLevel = 3 }: { diffs: AssignmentDiff[]; focusId?: string; names?: Record<string, string>; headingLevel?: 3 | 4 }) {
  if (diffs.length === 0) return <p className="text-caption text-fg-2">No one&apos;s policies would change.</p>
  const ordered = [...diffs].sort((a, b) => Number(b.employeeId === focusId) - Number(a.employeeId === focusId))
  const H = headingLevel === 3 ? 'h3' : 'h4'
  return (
    <div className="space-y-5">
      {ordered.map((d) => (
        <div key={d.employeeId} className="space-y-3">
          <H className="flex flex-wrap items-baseline gap-x-2 font-medium text-fg">
            {d.name || 'New employee'}
            <span className="text-caption font-normal text-fg-muted">from {formatDate(d.effectiveFrom)}</span>
          </H>
          <Group label="Switching">
            {d.switched.map((s) => (
              <Line key={s.to.policyId} icon={icon(ArrowRight, 'text-blue')}>
                {s.to.categoryLabel} switches from {s.from.policyName} to <strong className="font-medium">{s.to.policyName}</strong>.
              </Line>
            ))}
          </Group>
          <Group label="Gaining">
            {d.gained.map((p) => <Line key={p.policyId} icon={icon(Plus, 'text-success')}>Gains <strong className="font-medium">{p.policyName}</strong> ({p.categoryLabel}).</Line>)}
          </Group>
          <Group label="Losing">
            {d.lost.map((p) => <Line key={p.policyId} icon={icon(Minus, 'text-danger')}>Loses <strong className="font-medium">{p.policyName}</strong> ({p.categoryLabel}).</Line>)}
          </Group>
          <Group label="Also">
            {[
              ...(d.managerChanged ? [<Line key="m" icon={icon(Users, 'text-fg-muted')}>Manager changes to {names[d.managerChanged.to ?? ''] ?? 'nobody'}.</Line>] : []),
              ...d.groupsGained.map((g) => <Line key={`+${g}`} icon={icon(Plus, 'text-success')}>Joins the group {names[g] ?? g}.</Line>),
              ...d.groupsLost.map((g) => <Line key={`-${g}`} icon={icon(Minus, 'text-danger')}>Leaves the group {names[g] ?? g}.</Line>),
            ]}
          </Group>
        </div>
      ))}
    </div>
  )
}

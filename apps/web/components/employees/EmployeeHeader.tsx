import type { Employee, ResolveResult } from '@hr/core'
import { Pencil } from 'lucide-react'
import Link from 'next/link'
import { GrainBand } from '@/components/brand/GrainBand'
import { StatusBadge } from '@/components/policy/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatDate, label, location } from '@/lib/format'
import { Avatar } from './Avatar'

/** Grain band behind a solid title block: name, role line, manager, status, as-of date. */
export function EmployeeHeader({ record, result, date, today }: { record: Employee; result: ResolveResult; date: string; today: string }) {
  return (
    <GrainBand className="mb-6">
      <div className="rounded-xl border bg-surface-1 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <Avatar name={record.name} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-page-title break-words">{record.name}</h1>
                <StatusBadge status={record.status} employed={result.employed} />
              </div>
              <p className="mt-1 text-fg-2">
                {record.title} · <span className="font-mono text-[13px]">{record.level}</span> · {record.department} · {location(record.workCity, record.workState, record.workCountry)}
              </p>
            </div>
          </div>
          <Button asChild variant="secondary" size="sm"><Link href={`/employees/${record.employeeId}/edit`}><Pencil aria-hidden />Edit details</Link></Button>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-t pt-4 text-caption sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-micro text-fg-muted">Manager</dt>
            <dd className="mt-0.5">{result.manager ? <Link className="text-blue hover:underline" href={`/employees/${result.manager.employeeId}`}>{result.manager.name}</Link> : <span className="text-fg-2">No manager</span>}</dd></div>
          <div><dt className="text-micro text-fg-muted">Employment</dt><dd className="mt-0.5 text-fg-2">{label(record.employmentType)}, {label(record.payType)}, {label(record.workArrangement)}</dd></div>
          <div><dt className="text-micro text-fg-muted">Started</dt><dd className="mt-0.5 font-mono text-fg-2">{formatDate(record.joinDate)}{record.exitDate ? ` to ${formatDate(record.exitDate)}` : ''}</dd></div>
          <div><dt className="text-micro text-fg-muted">Showing</dt><dd className="mt-0.5 font-mono text-fg-2">{formatDate(date)}{date === today ? ' (today)' : ''}</dd></div>
        </dl>
      </div>
    </GrainBand>
  )
}

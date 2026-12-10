import { ArrowRight } from 'lucide-react'
import type { FieldChangeView } from '@/lib/types'

/** Changed fields only, old → new. A table on wide screens, stacked rows on phones. */
export function FieldTable({ fields }: { fields: FieldChangeView[] }) {
  if (fields.length === 0) return <p className="text-caption text-fg-muted">No field-level differences to show.</p>
  return (
    <>
      <table className="hidden w-full text-left md:table">
        <caption className="sr-only">Changed fields, before and after</caption>
        <thead>
          <tr className="border-b border-subtle text-micro text-fg-muted">
            <th scope="col" className="w-1/4 py-2 pr-4 font-medium">Field</th>
            <th scope="col" className="py-2 pr-4 font-medium">Before</th>
            <th scope="col" className="py-2 font-medium">After</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((f) => (
            <tr key={f.label} className="border-b border-subtle last:border-0 align-top">
              <th scope="row" className="py-2 pr-4 font-medium text-fg-2">{f.label}</th>
              <td className="py-2 pr-4 break-words text-fg-muted">{f.before}</td>
              <td className="py-2 break-words text-fg">{f.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="divide-y divide-subtle md:hidden">
        {fields.map((f) => (
          <div key={f.label} className="py-3">
            <dt className="text-micro text-fg-muted">{f.label}</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-x-2 break-words">
              <span className="text-fg-muted"><span className="sr-only">Before: </span>{f.before}</span>
              <ArrowRight aria-hidden className="size-3.5 text-fg-muted" />
              <span className="text-fg"><span className="sr-only">After: </span>{f.after}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}

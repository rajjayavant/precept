import { CircleAlert } from 'lucide-react'

/** Always-present polite live region: validation summaries and save results are announced. */
export function LiveStatus({ message, errors = [] }: { message?: string | null; errors?: string[] }) {
  const bad = errors.length > 0
  return (
    <div aria-live="polite" className="empty:hidden">
      {(message || bad) && (
        <div className={bad ? 'rounded-xl border border-danger/40 bg-danger/8 p-4' : 'text-caption text-fg-2'}>
          {message && <p className={bad ? 'flex items-start gap-2 font-medium text-danger' : ''}>{bad && <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />}{message}</p>}
          {bad && <ul className="mt-2 list-disc space-y-0.5 pl-9 text-caption text-fg">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        </div>
      )}
    </div>
  )
}

'use client'
import { ApiError } from '../lib/api'

/** API errors, with engine validation details listed in plain words. */
export function ErrorNotice({ error }: { error: unknown }) {
  if (!error) return null
  const message = error instanceof Error ? error.message : String(error)
  const details = error instanceof ApiError && Array.isArray(error.details) ? error.details : []
  return (
    <div className="notice error">
      <strong>{message}</strong>
      {details.length > 0 && (
        <ul style={{ margin: '.4rem 0 0' }}>
          {details.map((d, i) => {
            const item = typeof d === 'object' && d !== null ? (d as { message?: unknown; field?: unknown; path?: unknown }) : {}
            return <li key={i}>{String(item.message ?? JSON.stringify(d))}</li>
          })}
        </ul>
      )}
    </div>
  )
}

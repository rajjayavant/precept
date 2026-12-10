'use client'

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card stack">
      <h1>Something went wrong</h1>
      <p className="muted">{error.message}</p>
      <p className="small faint">If the API is not running, start everything with <code>bun run dev</code>.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  )
}

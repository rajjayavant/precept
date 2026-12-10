import Link from 'next/link'

/** "As of" date picker. A plain GET form: works without JavaScript. */
export function DateBar({ date, today, path, extra = {} }: { date: string; today: string; path: string; extra?: Record<string, string> }) {
  return (
    <form action={path} className="row">
      {Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="row small muted" htmlFor="as-of">As of</label>
      <input id="as-of" type="date" name="date" defaultValue={date} />
      <button className="btn" type="submit">Show</button>
      {date !== today && <Link className="small" href={`${path}?${new URLSearchParams({ ...extra }).toString()}`}>Back to today</Link>}
    </form>
  )
}

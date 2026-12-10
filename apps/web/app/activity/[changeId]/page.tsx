import type { Metadata } from 'next'
import Link from 'next/link'
import { EffectsList } from '@/components/activity/EffectsList'
import { FieldTable } from '@/components/activity/FieldTable'
import { Avatar } from '@/components/employees/Avatar'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { effectLabel, objectHref, timeOf } from '@/lib/activity'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'

type Props = { params: Promise<{ changeId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { entry } = await api.change((await params).changeId)
  return { title: `Change on ${formatDate(entry.at)}` }
}

const card = 'rounded-xl border bg-surface-1 p-4 sm:p-5'

export default async function ChangePage({ params }: Props) {
  const { entry, cause, effects } = await api.change((await params).changeId)
  const href = objectHref(entry)
  return (
    <>
      <PageHeader
        title="Change details"
        description={<span className="text-fg">{entry.sentence}</span>}
        actions={href ? <Button asChild variant="secondary"><Link href={href}>Open what changed</Link></Button> : undefined}
      />
      <div className="space-y-4">
        <section aria-label="Who and when" className={`${card} flex flex-wrap items-center gap-3`}>
          <Avatar name={entry.actorName.replace(/\s*\(.*\)$/, '')} />
          <p className="text-fg-2">
            <span className="text-fg">{entry.actorName}</span> on <span className="font-mono">{formatDate(entry.at)}</span> at <span className="font-mono">{timeOf(entry.at)}</span>
            {entry.note && <span className="block text-caption text-fg-muted">{entry.note}</span>}
          </p>
        </section>
        {cause && (
          <section aria-labelledby="cause-title" className={card}>
            <h2 id="cause-title" className="text-section">Caused by</h2>
            <p className="mt-1"><Link href={`/activity/${cause.changeId}`} className="text-blue underline decoration-blue/50 hover:decoration-blue">{cause.sentence}</Link></p>
          </section>
        )}
        <section aria-labelledby="fields-title" className={card}>
          <h2 id="fields-title" className="mb-3 text-section">What changed</h2>
          <FieldTable fields={entry.fields} />
        </section>
        <section aria-labelledby="effects-title" className={card}>
          <h2 id="effects-title" className="text-section">Effects</h2>
          <p className="mb-3 text-caption text-fg-muted">{entry.effectCount > 0 ? `${effectLabel(entry)} recorded because of this change.` : 'Nothing else was recorded because of this change.'}</p>
          <EffectsList effects={effects} />
        </section>
        <details className={card}>
          <summary className="cursor-pointer font-medium text-fg-2">Show raw record</summary>
          <p className="mt-2 text-caption text-fg-muted">The stored log entry, for engineers.</p>
          <pre className="mt-2 max-h-96 overflow-auto rounded-lg border bg-canvas p-3 font-mono text-[13px] whitespace-pre-wrap break-all text-fg-2">
            {JSON.stringify({ changeId: entry.changeId, at: entry.at, actorId: entry.actorId, objectType: entry.objectType, objectId: entry.objectId, action: entry.action, causedBy: entry.causedBy, note: entry.note, before: entry.before, after: entry.after }, null, 2)}
          </pre>
        </details>
      </div>
    </>
  )
}

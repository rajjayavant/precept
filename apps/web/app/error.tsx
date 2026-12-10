'use client'
import { EmptyState } from '@/components/brand/EmptyState'
import { Button } from '@/components/ui/button'

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="pt-6">
      <h1 className="sr-only">Something went wrong</h1>
      <EmptyState
        title="Something went wrong"
        body={`${error.message}. If the API isn't running, start everything with bun run dev.`}
        action={<Button variant="secondary" onClick={reset}>Try again</Button>}
      />
    </div>
  )
}

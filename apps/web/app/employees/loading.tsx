import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading employees">
      <Skeleton className="mb-2 h-9 w-48" />
      <Skeleton className="mb-6 h-5 w-72" />
      <Skeleton className="mb-3 h-9 w-full max-w-md" />
      <div className="space-y-px overflow-hidden rounded-xl border">
        {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-12 rounded-none" />)}
      </div>
    </div>
  )
}

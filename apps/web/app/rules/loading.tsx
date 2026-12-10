import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading rules">
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="relative mx-3 -mt-20 h-32 rounded-xl border sm:mx-6" />
      <div className="mt-6 space-y-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>
    </div>
  )
}

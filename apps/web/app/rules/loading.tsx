import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading rules">
      <Skeleton className="h-52 rounded-xl" />
      <div className="mt-6 space-y-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>
    </div>
  )
}

import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading groups">
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="relative mx-3 -mt-20 h-32 rounded-xl border sm:mx-6" />
      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
    </div>
  )
}

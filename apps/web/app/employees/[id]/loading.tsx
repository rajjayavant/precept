import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading employee">
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="relative mx-3 -mt-20 h-44 rounded-xl border sm:mx-6" />
      <Skeleton className="mt-6 mb-4 h-10 w-64" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    </div>
  )
}

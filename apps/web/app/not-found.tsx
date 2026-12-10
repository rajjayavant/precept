import Link from 'next/link'
import { EmptyState } from '@/components/brand/EmptyState'
import { Button } from '@/components/ui/button'

export const metadata = { title: 'Not found' }

export default function NotFound() {
  return (
    <div className="pt-6">
      <h1 className="sr-only">Page not found</h1>
      <EmptyState title="That page doesn't exist" body="The link may be old, or the person or rule may have been removed." action={<Button asChild variant="secondary"><Link href="/employees">Go to employees</Link></Button>} />
    </div>
  )
}

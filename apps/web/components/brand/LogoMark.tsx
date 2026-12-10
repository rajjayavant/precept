import Image from 'next/image'
import { cn } from '@/lib/utils'

/** The Precept mark: three stacked rules, the top one lit. alt="Precept" names the link it sits in. */
export function LogoMark({ className, size = 24 }: { className?: string; size?: number }) {
  return <Image src="/brand/mark-256.png" alt="Precept" width={size} height={size} priority className={cn('shrink-0', className)} />
}

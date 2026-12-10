'use client'
import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { LogoMark } from '@/components/brand/LogoMark'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { AsOfDatePicker } from './AsOfDatePicker'
import { Breadcrumbs } from './Breadcrumbs'
import { SearchButton } from './SearchButton'
import { ThemeToggle } from './ThemeToggle'
import { TourLauncher } from '@/components/tour/TourLauncher'
import { TOUR_TARGETS } from '@/lib/tour/targets'

/** Sticky; turns translucent and blurred once the page scrolls. Height is --topbar-h (scroll-padding-top). */
export function TopBar({ today, names }: { today: string; names: Record<string, string> }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex h-(--topbar-h) items-center gap-3 border-b px-3 transition-[background-color,border-color] md:px-4 lg:px-6',
        scrolled ? 'border-border bg-canvas/75 backdrop-blur-[16px]' : 'border-transparent bg-canvas',
      )}
    >
      <SidebarTrigger className="size-8 md:hidden" aria-label="Open navigation" data-tour={TOUR_TARGETS.menuButton} />
      <Link href="/employees" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md md:hidden"><LogoMark size={20} /></Link>
      <div className="min-w-0 flex-1"><Breadcrumbs names={names} /></div>
      <Suspense fallback={null}>
        <AsOfDatePicker today={today} className="hidden items-center gap-2 sm:flex" />
      </Suspense>
      <SearchButton />
      <TourLauncher />
      <div className="max-md:hidden"><ThemeToggle /></div>
    </header>
  )
}

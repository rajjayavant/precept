'use client'
import type { ReactNode } from 'react'
import { SidebarProvider } from '@/components/ui/sidebar'
import { TourProvider } from '@/components/tour/TourProvider'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import { useMediaQuery } from '@/lib/motion'
import type { NamedGroup, Person } from '@/lib/types'
import { AppSidebar } from './AppSidebar'
import { CommandPalette } from './CommandPalette'
import { PaletteProvider } from './palette-context'
import { TopBar } from './TopBar'

/** Sidebar: full at >= 1024px, icons from 768px, off-canvas sheet below (shadcn's mobile mode). */
export function AppShell({ children, today, people, groups, ruleNames }: { children: ReactNode; today: string; people: Person[]; groups: NamedGroup[]; ruleNames: Record<string, string> }) {
  const wide = useMediaQuery('(min-width: 1024px)', true)
  const names = { ...ruleNames, ...Object.fromEntries([...people.map((p) => [p.employeeId, p.name]), ...groups.map((g) => [g.groupId, g.name])]) }
  return (
    <TooltipProvider delayDuration={300}>
      <TourProvider>
      <PaletteProvider>
        <SidebarProvider open={wide} onOpenChange={() => {}}>
          <AppSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar today={today} names={names} />
            <main id="content" tabIndex={-1} className="mx-auto w-full max-w-[1240px] flex-1 px-3 pt-4 pb-16 outline-none sm:px-4 md:px-4 lg:px-6">
              {children}
            </main>
          </div>
          <CommandPalette people={people} groups={groups} />
        </SidebarProvider>
      </PaletteProvider>
      </TourProvider>
      <Toaster position="bottom-right" />
    </TooltipProvider>
  )
}

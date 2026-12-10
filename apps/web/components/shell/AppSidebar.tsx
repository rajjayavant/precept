'use client'
import { BookOpen, History, Search, Settings, Users, UsersRound } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogoMark } from '@/components/brand/LogoMark'
import { Shortcut } from '@/components/brand/Keycap'
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from '@/components/ui/sidebar'
import { usePalette } from './palette-context'
import { ThemeToggle } from './ThemeToggle'

const NAV = [
  { href: '/employees', label: 'Employees', icon: Users },
  { href: '/rules', label: 'Rules', icon: BookOpen },
  { href: '/groups', label: 'Groups', icon: UsersRound },
  { href: '/activity', label: 'Activity', icon: History },
]

const ACTIVE =
  'relative h-9 text-fg-2 hover:bg-surface-2 hover:text-fg data-[active=true]:bg-surface-3 data-[active=true]:font-medium data-[active=true]:text-fg ' +
  'data-[active=true]:before:absolute data-[active=true]:before:inset-y-1.5 data-[active=true]:before:left-0 data-[active=true]:before:w-0.5 data-[active=true]:before:rounded-full data-[active=true]:before:bg-blue'

export function AppSidebar() {
  const path = usePathname()
  const { setOpen } = usePalette()
  const { state, isMobile, setOpenMobile } = useSidebar()
  const collapsed = state === 'collapsed' && !isMobile
  const close = () => setOpenMobile(false)
  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarHeader className="h-14 justify-center px-3">
        <Link href="/employees" onClick={close} className="flex items-center gap-2.5 rounded-md px-1 font-semibold text-fg">
          <LogoMark />
          {!collapsed && <span className="truncate text-[15px] tracking-[-0.01em]">Policy assignments</span>}
          {collapsed && <span className="sr-only">Policy assignments</span>}
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-2 pt-2">
        <nav aria-label="Main">
          <SidebarMenu>
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = path === href || path.startsWith(`${href}/`)
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton asChild isActive={active} tooltip={label} className={ACTIVE}>
                    <Link href={href} onClick={close} aria-current={active ? 'page' : undefined}>
                      <Icon aria-hidden />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </nav>
      </SidebarContent>
      <SidebarFooter className="gap-1 px-2 pb-3">
        <nav aria-label="Settings">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={path.startsWith('/settings')} tooltip="Policies and setup" className={ACTIVE}>
                <Link href="/settings/policies" onClick={close} aria-current={path.startsWith('/settings') ? 'page' : undefined}>
                  <Settings aria-hidden />
                  <span>Policies and setup</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </nav>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Search (⌘K)" className="h-9 text-fg-2 hover:bg-surface-2 hover:text-fg" onClick={() => { close(); setOpen(true) }}>
              <Search aria-hidden />
              <span className="flex-1">Search</span>
              <Shortcut keys={['⌘', 'K']} />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className={collapsed ? 'flex justify-center' : 'px-0'}>
          <ThemeToggle withLabel={!collapsed} />
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}

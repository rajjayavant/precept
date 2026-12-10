'use client'
import { ArrowRight, BookOpen, History, Plus, Settings, ScrollText, SunMoon, User, Users, UsersRound } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { Dialog as D } from 'radix-ui'
import { GrainLayer } from '@/components/brand/GrainBand'
import { Keycap } from '@/components/brand/Keycap'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { api } from '@/lib/api'
import { setTheme } from '@/lib/theme'
import type { NamedGroup, Person } from '@/lib/types'
import { usePalette } from './palette-context'

interface RuleHit { ruleKey: string; name: string; category: string }

function Row({ icon, children, hint, onSelect, value }: { icon: ReactNode; children: ReactNode; hint?: ReactNode; onSelect: () => void; value: string }) {
  return (
    <CommandItem value={value} onSelect={onSelect} className="min-h-10 gap-3 rounded-lg px-3 data-[selected=true]:bg-surface-2">
      <span aria-hidden className="text-fg-muted">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint}
    </CommandItem>
  )
}

/** ⌘K: jump to people and rules, or run an action. Keyboard first; also opened by the search button. */
export function CommandPalette({ people, groups }: { people: Person[]; groups: NamedGroup[] }) {
  const { open, setOpen } = usePalette()
  const router = useRouter()
  const [rules, setRules] = useState<RuleHit[] | null>(null)

  useEffect(() => {
    if (!open || rules) return
    api.rules()
      .then((cats) => {
        const seen = new Set<string>()
        setRules(cats.flatMap((c) => c.rules.filter((r) => !seen.has(r.ruleKey) && seen.add(r.ruleKey)).map((r) => ({ ruleKey: r.ruleKey, name: r.name, category: c.label }))))
      })
      .catch(() => setRules([]))
  }, [open, rules])

  const run = (fn: () => void) => { setOpen(false); fn() }
  const go = (href: string) => run(() => router.push(href))
  const enter = <Keycap>↵</Keycap>

  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-canvas/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <div aria-hidden className="pointer-events-none fixed top-[10vh] left-1/2 z-50 h-[440px] w-[min(680px,94vw)] -translate-x-1/2 rounded-[40px] opacity-50 blur-3xl">
          <GrainLayer shape="corners" className="rounded-[40px]" />
        </div>
        <D.Content
          className="fixed top-[12vh] left-1/2 z-50 w-[min(640px,calc(100vw-1.5rem))] -translate-x-1/2 overflow-hidden rounded-2xl border bg-surface-3/92 backdrop-blur-[16px] data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <D.Title className="sr-only">Command palette</D.Title>
          <D.Description className="sr-only">Search people, groups and rules, or run an action. Use the arrow keys and Enter.</D.Description>
          <Command label="Search people, groups, rules and actions" loop className="bg-transparent **:data-[slot=command-input-wrapper]:h-12 **:data-[slot=command-input-wrapper]:px-4 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-micro [&_[cmdk-group-heading]]:text-fg-muted">
            <CommandInput placeholder="Search people, groups, rules and actions…" className="h-12 text-[15px] focus-visible:outline-none!" />
            <CommandList className="max-h-[min(420px,60vh)] p-2">
              <CommandEmpty>No matches. Try a name or a rule.</CommandEmpty>
              <CommandGroup heading="Actions">
                <Row value="Add employee" icon={<Plus className="size-4" />} hint={enter} onSelect={() => go('/employees/new')}>Add employee</Row>
                <Row value="New rule" icon={<Plus className="size-4" />} hint={enter} onSelect={() => go('/rules/new')}>New rule</Row>
                <Row value="Go to employees" icon={<Users className="size-4" />} hint={enter} onSelect={() => go('/employees')}>Go to employees</Row>
                <Row value="New group" icon={<Plus className="size-4" />} hint={enter} onSelect={() => go('/groups/new')}>New group</Row>
                <Row value="Go to rules" icon={<BookOpen className="size-4" />} hint={enter} onSelect={() => go('/rules')}>Go to rules</Row>
                <Row value="Go to groups" icon={<UsersRound className="size-4" />} hint={enter} onSelect={() => go('/groups')}>Go to groups</Row>
                <Row value="Go to activity log changes history" icon={<History className="size-4" />} hint={enter} onSelect={() => go('/activity')}>Go to activity</Row>
                <Row value="Go to policies settings setup checklist defaults" icon={<Settings className="size-4" />} hint={enter} onSelect={() => go('/settings/policies')}>Go to policies and setup</Row>
                <Row value="New policy" icon={<Plus className="size-4" />} hint={enter} onSelect={() => go('/settings/policies')}>New policy</Row>
                <Row value="Run the daily update" icon={<History className="size-4" />} hint={enter} onSelect={() => go('/activity')}>Run the daily update</Row>
                <Row value="Toggle theme" icon={<SunMoon className="size-4" />} hint={enter}
                  onSelect={() => run(() => setTheme(document.documentElement.classList.contains('light') ? 'dark' : 'light'))}>Switch theme</Row>
              </CommandGroup>
              <CommandGroup heading="Employees">
                {people.map((p) => (
                  <Row key={p.employeeId} value={`person ${p.name}`} icon={<User className="size-4" />} onSelect={() => go(`/employees/${p.employeeId}`)}
                    hint={<span className="text-caption text-fg-muted">{p.employed ? 'Employee' : 'Not employed today'}</span>}>{p.name}</Row>
                ))}
              </CommandGroup>
              <CommandGroup heading="Groups">
                {groups.map((g) => (
                  <Row key={g.groupId} value={`group ${g.name}`} icon={<UsersRound className="size-4" />} onSelect={() => go(`/groups/${g.groupId}`)}
                    hint={<span className="text-caption text-fg-muted">Group</span>}>{g.name}</Row>
                ))}
              </CommandGroup>
              <CommandGroup heading="Rules">
                {rules === null && <p className="px-3 py-2 text-caption text-fg-muted">Loading rules…</p>}
                {rules?.map((r) => (
                  <Row key={r.ruleKey} value={`rule ${r.name} ${r.category}`} icon={<ScrollText className="size-4" />} onSelect={() => go(`/rules/${r.ruleKey}`)}
                    hint={<span className="text-caption text-fg-muted">{r.category}</span>}>{r.name}</Row>
                ))}
              </CommandGroup>
            </CommandList>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-2 text-caption text-fg-muted">
              <span className="flex items-center gap-1"><Keycap>↑</Keycap><Keycap>↓</Keycap> to move</span>
              <span className="flex items-center gap-1"><Keycap>↵</Keycap> to open</span>
              <span className="flex items-center gap-1"><Keycap>esc</Keycap> to close</span>
              <ArrowRight aria-hidden className="ml-auto hidden size-3.5 sm:block" />
            </div>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}

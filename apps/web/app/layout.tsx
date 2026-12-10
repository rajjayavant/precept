import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import type { ReactNode } from 'react'
import { GrainOverlay } from '@/components/brand/GrainOverlay'
import { AppShell } from '@/components/shell/AppShell'
import { api } from '@/lib/api'
import { THEME_SCRIPT } from '@/lib/theme'
import type { NamedGroup, Person } from '@/lib/types'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Policy assignments', template: '%s · Policy assignments' },
  description: 'Who gets which policy, from when, and why',
}

/** Shell data: today, people and groups (breadcrumbs, command palette). Degrades if the API is down. */
async function shellData(): Promise<{ today: string; people: Person[]; groups: NamedGroup[]; ruleNames: Record<string, string> }> {
  try {
    const [{ today }, people, groups, rules] = await Promise.all([api.health(), api.people(), api.groups(), api.rules()])
    const ruleNames = Object.fromEntries(rules.flatMap((c) => c.rules.map((r) => [r.ruleKey, r.name])))
    return { today, people, groups: groups.map(({ groupId, name }) => ({ groupId, name })), ruleNames }
  } catch {
    return { today: new Date().toISOString().slice(0, 10), people: [], groups: [], ruleNames: {} }
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { today, people, groups, ruleNames } = await shellData()
  return (
    <html lang="en" className={`dark ${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#content" className="sr-only z-[70] rounded-full bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        <AppShell today={today} people={people} groups={groups} ruleNames={ruleNames}>{children}</AppShell>
        <GrainOverlay />
      </body>
    </html>
  )
}

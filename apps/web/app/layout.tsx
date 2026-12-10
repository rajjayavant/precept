import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import type { ReactNode } from 'react'
import { GrainOverlay } from '@/components/brand/GrainOverlay'
import { AppShell } from '@/components/shell/AppShell'
import { api } from '@/lib/api'
import { THEME_SCRIPT } from '@/lib/theme'
import type { Person } from '@/lib/types'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Policy assignments', template: '%s · Policy assignments' },
  description: 'Who gets which policy, from when, and why',
}

/** Shell data: today and a people list (breadcrumbs, command palette). Degrades if the API is down. */
async function shellData(): Promise<{ today: string; people: Person[] }> {
  try {
    const [{ today }, people] = await Promise.all([api.health(), api.people()])
    return { today, people }
  } catch {
    return { today: new Date().toISOString().slice(0, 10), people: [] }
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { today, people } = await shellData()
  return (
    <html lang="en" className={`dark ${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#content" className="sr-only z-[70] rounded-full bg-primary px-4 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        <AppShell today={today} people={people}>{children}</AppShell>
        <GrainOverlay />
      </body>
    </html>
  )
}

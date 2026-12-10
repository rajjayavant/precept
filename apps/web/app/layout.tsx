import Link from 'next/link'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata = { title: 'Policy assignments', description: 'Who gets which policy, from when, and why' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <Link href="/employees" className="brand">Policy assignments</Link>
            <nav className="nav">
              <Link href="/employees">People</Link>
              <Link href="/rules">Rules</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  )
}

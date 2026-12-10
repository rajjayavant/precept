'use client'
import { BookOpen, Lightbulb, ScrollText } from 'lucide-react'
import { useRef, useState } from 'react'
import { LogoMark } from '@/components/brand/LogoMark'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useTour } from './tour-context'

const CONCEPTS = [
  { icon: BookOpen, title: 'Policies', body: 'What people get: vacation plans, pay schedules, apps, trainings.' },
  { icon: ScrollText, title: 'Rules', body: 'Who gets what. The first matching rule wins.' },
  { icon: Lightbulb, title: 'Explanations', body: 'Every assignment shows exactly why, on any date.' },
]

/** First visit only: the three ideas behind Precept, and an offer to take the tour. */
export function TourWelcome({ open }: { open: boolean }) {
  const tour = useTour()
  const [never, setNever] = useState(false)
  const primary = useRef<HTMLButtonElement>(null)
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) tour.dismissWelcome(never) }}>
      <DialogContent className="sm:max-w-xl" onOpenAutoFocus={(e) => { e.preventDefault(); primary.current?.focus() }}>
        <DialogHeader>
          <LogoMark size={32} className="mb-2" />
          <DialogTitle className="text-page-title">Welcome to Precept</DialogTitle>
          <DialogDescription className="text-body text-fg-2">Policies that assign themselves, and explain why. Three ideas to start with:</DialogDescription>
        </DialogHeader>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {CONCEPTS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-xl border bg-surface-2 p-3">
              <Icon aria-hidden className="size-4 text-blue" />
              <p className="mt-2 font-medium text-fg">{title}</p>
              <p className="mt-0.5 text-caption text-fg-2">{body}</p>
            </li>
          ))}
        </ul>
        <DialogFooter className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label htmlFor="tour-never" className="flex min-h-6 cursor-pointer items-center gap-2 text-caption text-fg-2">
            <input id="tour-never" type="checkbox" checked={never} onChange={(e) => setNever(e.target.checked)} className="size-4 accent-[var(--accent-blue)]" />
            Don&apos;t show again
          </label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="ghost" onClick={() => tour.dismissWelcome(never)}>Explore on my own</Button>
            <Button ref={primary} onClick={() => tour.start({ opener: document.querySelector<HTMLElement>('[data-tour="help-menu"]') })}>Take the 1-minute tour</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

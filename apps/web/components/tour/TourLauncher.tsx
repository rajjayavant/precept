'use client'
import { Check, CircleHelp, Play, RotateCcw } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TOUR_TARGETS } from '@/lib/tour/targets'
import { TOUR } from '@/lib/tour/tours'
import { useTour } from './tour-context'

/** "Help" in the top bar: take or replay the tour (✓ once finished), and reset its progress. */
export function TourLauncher() {
  const tour = useTour()
  const trigger = useRef<HTMLButtonElement>(null)
  const done = tour.progress.completed.includes(TOUR.id)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} variant="ghost" size="sm" data-tour={TOUR_TARGETS.helpMenu} className="gap-1.5" aria-label="Help and tour">
          <CircleHelp aria-hidden />
          <span className="max-lg:sr-only">Help</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-micro text-fg-muted">Guided tour</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => tour.start({ opener: trigger.current })} className="min-h-9 items-start">
          {done ? <Check aria-hidden className="mt-0.5 text-success" /> : <Play aria-hidden className="mt-0.5" />}
          <span className="flex-1">
            <span className="block text-fg">{done ? 'Replay the tour' : 'Take the tour'}{done && <span className="sr-only"> (done)</span>}</span>
            <span className="block text-caption text-fg-muted">{TOUR.steps.length} steps, about a minute</span>
          </span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={tour.resetProgress} className="min-h-9 text-fg-2">
          <RotateCcw aria-hidden />Reset tour progress
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

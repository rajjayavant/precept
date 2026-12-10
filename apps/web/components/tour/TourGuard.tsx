'use client'
import { cloneElement, type ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTourRunning } from './tour-context'

/**
 * Wraps a Save / Apply / Activate button: while a tour runs it is disabled, with a tooltip saying
 * why (the wrapper takes focus and hover, since a disabled button gets neither). Tours never write.
 */
export function TourGuard({ children }: { children: ReactElement<{ disabled?: boolean }> }) {
  const running = useTourRunning()
  if (!running) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex rounded-full">{cloneElement(children, { disabled: true })}</span>
      </TooltipTrigger>
      <TooltipContent>Finish or exit the tour to save.</TooltipContent>
    </Tooltip>
  )
}

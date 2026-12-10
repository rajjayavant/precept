'use client'
import { X } from 'lucide-react'
import { useId } from 'react'
import type { TooltipRenderProps } from 'react-joyride'
import { Shortcut } from '@/components/brand/Keycap'
import { Button } from '@/components/ui/button'
import { useMediaQuery } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { TOUR } from '@/lib/tour/tours'
import { useTour, type TourStepData } from './tour-context'

const isStepData = (d: unknown): d is TourStepData => typeof d === 'object' && d !== null && 'flat' in d && 'total' in d

/**
 * Our tooltip for every step (Joyride only positions it). A dialog named by its title, with the step
 * count in a live region. Next carries data-action="primary": Joyride focuses it when the step opens.
 */
export function TourTooltip({ step, tooltipProps }: TooltipRenderProps) {
  const tour = useTour()
  const phone = useMediaQuery('(max-width: 767px)')
  const titleId = useId()
  const bodyId = useId()
  if (!isStepData(step.data)) return null
  const { flat, index, total } = step.data
  const last = index === total - 1
  const { hint } = flat.def

  return (
    <div
      {...tooltipProps}
      role="dialog"
      aria-modal
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      data-tour-tooltip=""
      className={cn(
        'relative overflow-hidden border bg-surface-3 text-fg',
        phone ? 'max-h-[60vh] w-full overflow-y-auto rounded-t-2xl border-x-0 [[data-tour-sheet=top]_&]:rounded-t-none [[data-tour-sheet=top]_&]:rounded-b-2xl' : 'w-[360px] max-w-[calc(100vw-24px)] rounded-2xl',
      )}
    >
      <div aria-hidden className="grain-fallback h-1.5" />
      <div className="p-4">
        <div className="flex items-baseline gap-3 pr-9">
          <p className="min-w-0 text-micro text-fg-muted">{TOUR.title}</p>
          <p aria-live="polite" aria-atomic className="ml-auto shrink-0 font-mono text-[12px] text-fg-muted">Step {index + 1} of {total}</p>
        </div>
        <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-surface-1">
          <div className="h-full rounded-full bg-blue" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
        <h2 id={titleId} className="mt-3 text-[16px] leading-6 font-semibold text-fg">{flat.def.title}</h2>
        <p id={bodyId} className="mt-1 text-body text-fg-2">{flat.def.body}</p>
        {hint && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-caption text-fg-muted">
            <span className="font-medium text-fg-2">Try it:</span> {hint.text}
            {hint.keys && <Shortcut keys={hint.keys} label={hint.keys.join(' ').replace('⌘', 'Command')} />}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="-ml-2 text-fg-muted hover:text-fg" onClick={() => tour.exit('skip')}>Skip tour</Button>
          <div className="ml-auto flex items-center gap-2">
            {index > 0 && <Button type="button" variant="ghost" size="sm" onClick={tour.back}>Back</Button>}
            <Button type="button" size="sm" data-action="primary" onClick={tour.next}>{last ? 'Finish' : 'Next'}</Button>
          </div>
        </div>
      </div>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Exit tour" className="absolute top-3.5 right-2.5" onClick={() => tour.exit('exit')}>
        <X aria-hidden />
      </Button>
    </div>
  )
}

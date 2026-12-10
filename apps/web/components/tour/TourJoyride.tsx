'use client'
import { useMemo } from 'react'
import { EVENTS, useJoyride, type Step } from 'react-joyride'
import { useMediaQuery, usePrefersReducedMotion } from '@/lib/motion'
import { tourSelector } from '@/lib/tour/targets'
import { targetFor } from '@/lib/tour/tours'
import type { ActiveTour, TourStepData } from './tour-context'
import { TourTooltip } from './TourTooltip'

/**
 * Joyride in controlled mode: the provider owns the step index and `run` (false while it moves to the
 * next step's page and target). Joyride draws the spotlight, positions our tooltip and traps focus.
 */
export function TourJoyride({ active, shown }: { active: ActiveTour | null; shown: boolean }) {
  const reduced = usePrefersReducedMotion()
  const phone = useMediaQuery('(max-width: 767px)')
  const steps = useMemo<Step[]>(() => {
    if (!active) return []
    return active.steps.map((s, i) => {
      const target = targetFor(s.def, phone)
      const placement = phone ? (s.def.mobilePlacement ?? s.def.placement ?? 'bottom') : (s.def.placement ?? 'auto')
      const data: TourStepData = { flat: s, index: i, total: active.steps.length }
      return {
        id: s.def.id,
        target: target ? tourSelector(target) : 'body',
        placement: target ? placement : 'center',
        title: s.def.title,
        content: s.def.body,
        data,
        // Phones: the provider scrolls the target into view and the tooltip is a sheet (globals.css).
        skipScroll: phone,
      }
    })
  }, [active, phone])

  const { Tour } = useJoyride({
    steps,
    run: shown,
    stepIndex: active?.index ?? 0,
    continuous: true,
    tooltipComponent: TourTooltip,
    loaderComponent: null,
    options: {
      zIndex: 1000,
      overlayColor: 'rgb(0 0 0 / 0.6)',
      spotlightRadius: 12,
      spotlightPadding: 6,
      offset: 14,
      skipBeacon: true,
      blockTargetInteraction: true, // nothing under the spotlight can be clicked: tours never write
      overlayClickAction: false,
      dismissKeyAction: false, // the provider handles Esc, → and ←
      scrollOffset: 96, // below the sticky top bar
      scrollDuration: reduced ? 0 : 300,
      targetWaitTimeout: 1000,
      width: phone ? '100%' : 360,
    },
    floatingOptions: { hideArrow: true },
    styles: {
      floater: { filter: 'none', transition: reduced ? 'none' : 'opacity 0.2s cubic-bezier(0.2, 0, 0, 1)' },
      spotlight: { style: { stroke: 'var(--accent-blue)', strokeWidth: 2 } },
    },
    onEvent: (e) => {
      if (e.type === EVENTS.ERROR && process.env.NODE_ENV === 'development') console.warn('[tour] joyride error', e.error)
    },
  })
  return Tour
}

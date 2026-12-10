'use client'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { onTourEvent } from '@/lib/tour/analytics'
import { EMPTY_PROGRESS, readProgress, updateProgress, type TourProgress } from '@/lib/tour/storage'
import { TOUR, targetFor, tourSteps, type FlatStep } from '@/lib/tour/tours'
import { TourContext, type ActiveTour, type TourContextValue } from './tour-context'
import { TourJoyride } from './TourJoyride'
import { TourWelcome } from './TourWelcome'
import { atRoute, waitForTarget } from './useTourTarget'

const PHONE = '(max-width: 767px)'
const isPhone = () => window.matchMedia(PHONE).matches

/** Phones show the tooltip as a sheet: scroll the target up, and put the sheet where it won't cover it. */
function placeOnPhone(el: HTMLElement) {
  el.scrollIntoView({ block: 'center', behavior: 'instant' })
  const r = el.getBoundingClientRect()
  document.documentElement.dataset.tourSheet = r.top + r.height / 2 > window.innerHeight * 0.5 ? 'top' : 'bottom'
}

/**
 * Owns the tour: which run, which step, and moving between steps. Before a step shows, it pauses
 * Joyride, navigates to the step's route if needed, and waits for the target (5s). A target that
 * never appears is skipped with a dev warning, so nobody gets stuck. Tours never write data.
 */
export function TourProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [active, setActive] = useState<ActiveTour | null>(null)
  const [shown, setShown] = useState(false)
  const [progress, setProgress] = useState<TourProgress>(EMPTY_PROGRESS)
  const [welcome, setWelcome] = useState(false)
  const activeRef = useRef<ActiveTour | null>(null)
  const token = useRef(0)
  const opener = useRef<HTMLElement | null>(null)
  activeRef.current = active

  const end = useCallback((reason: 'finish' | 'skip' | 'exit') => {
    const cur = activeRef.current
    token.current++
    setShown(false)
    setActive(null)
    delete document.documentElement.dataset.tourSheet
    if (!cur) return
    onTourEvent(reason, TOUR.id, cur.index)
    if (reason === 'finish') setProgress(updateProgress((p) => ({ ...p, completed: [...new Set([...p.completed, TOUR.id])], last: null })))
    // Focus back where the tour started (after Joyride's own focus clean-up), never lost to <body>.
    const back = opener.current
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const target = back?.isConnected ? back : document.getElementById('content')
      target?.focus({ preventScroll: true })
    }))
  }, [])

  const show = useCallback(async (steps: FlatStep[], from: number, dir: 1 | -1) => {
    const mine = ++token.current
    setShown(false)
    for (let at = from; at >= 0 && at < steps.length; at += dir) {
      const step = steps[at]
      if (!step) break
      setActive({ steps, index: at })
      if (!atRoute(step.route)) router.push(step.route, { scroll: false })
      const phone = isPhone()
      const target = await waitForTarget(targetFor(step.def, phone), step.route, { ready: step.def.waitForReady })
      if (mine !== token.current) return
      if (target) {
        if (phone && target instanceof HTMLElement) placeOnPhone(target)
        else delete document.documentElement.dataset.tourSheet
        setShown(true)
        setProgress(updateProgress((p) => ({ ...p, last: { run: TOUR.id, index: at } })))
        onTourEvent('step', TOUR.id, at)
        return
      }
      if (process.env.NODE_ENV === 'development') console.warn(`[tour] skipped "${step.def.id}": its target never appeared on ${step.route}`)
      onTourEvent('target_missing', TOUR.id, at)
    }
    if (mine === token.current) end(dir === 1 ? 'finish' : 'exit')
  }, [router, end])

  const start = useCallback<TourContextValue['start']>((opts) => {
    const steps = tourSteps()
    opener.current = opts?.opener ?? null
    setWelcome(false)
    setProgress(updateProgress((p) => ({ ...p, dismissed: true })))
    const from = Math.min(Math.max((opts?.step ?? 1) - 1, 0), steps.length - 1)
    onTourEvent('start', TOUR.id, from)
    void show(steps, from, 1)
  }, [show])

  const next = useCallback(() => {
    const cur = activeRef.current
    if (!cur) return
    if (cur.index >= cur.steps.length - 1) end('finish')
    else void show(cur.steps, cur.index + 1, 1)
  }, [show, end])

  const back = useCallback(() => {
    const cur = activeRef.current
    if (cur && cur.index > 0) { onTourEvent('back', TOUR.id, cur.index); void show(cur.steps, cur.index - 1, -1) }
  }, [show])

  const exit = useCallback((reason: 'skip' | 'exit') => end(reason), [end])

  // First load: ?tour= starts a tour; otherwise offer to resume, or welcome a first-time visitor.
  useEffect(() => {
    const stored = readProgress()
    setProgress(stored)
    const params = new URLSearchParams(window.location.search)
    const asked = params.get('tour')
    if (asked === TOUR.id) { start({ step: Number(params.get('step')) || 1 }); return }
    if (stored.last) {
      const { index } = stored.last
      const clear = () => setProgress(updateProgress((p) => ({ ...p, last: null })))
      toast(`Resume tour from step ${index + 1}?`, {
        id: 'tour-resume', duration: Infinity,
        action: { label: 'Resume', onClick: () => { onTourEvent('resume', TOUR.id, index); start({ step: index + 1 }) } },
        cancel: { label: 'Dismiss', onClick: clear },
        onDismiss: clear,
      })
      return
    }
    if (stored.dismissed || sessionStorage.getItem('precept.tour.welcomed') === '1') return
    // Open after the page has fully loaded and hydrated: a modal marks the rest of the page
    // aria-hidden, which must not happen to parts React hasn't hydrated yet.
    let timer = 0
    const open = () => { timer = window.setTimeout(() => setWelcome(true), 300) }
    if (document.readyState === 'complete') open()
    else window.addEventListener('load', open, { once: true })
    return () => { window.removeEventListener('load', open); clearTimeout(timer) }
  }, [start])

  // Keyboard while a tooltip shows: → / Enter next, ← back, Esc exit. Buttons handle their own Enter.
  useEffect(() => {
    if (!active || !shown) return
    const onKey = (e: KeyboardEvent) => {
      const onControl = e.target instanceof HTMLElement && e.target.closest('button, a, input, select, textarea')
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && !onControl)) { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back() }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); exit('exit') }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [active, shown, next, back, exit])

  const value = useMemo<TourContextValue>(() => ({
    active, progress, start, next, back, exit,
    shownStep: active && shown ? active.steps[active.index]?.def ?? null : null,
    currentStep: active?.steps[active.index]?.def ?? null,
    dismissWelcome: (forever) => {
      setWelcome(false)
      sessionStorage.setItem('precept.tour.welcomed', '1')
      if (forever) setProgress(updateProgress((p) => ({ ...p, dismissed: true })))
    },
    resetProgress: () => setProgress(updateProgress(() => EMPTY_PROGRESS)),
  }), [active, shown, progress, start, next, back, exit])

  return (
    <TourContext.Provider value={value}>
      {children}
      <TourJoyride active={active} shown={shown} />
      <TourWelcome open={welcome} />
    </TourContext.Provider>
  )
}

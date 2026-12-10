'use client'
import { useEffect, useState } from 'react'
import { tourSelector, type TourTargetId } from '@/lib/tour/targets'

const TIMEOUT_MS = 5000

/** Path plus query, with the query sorted, so `?a=1&b=2` and `?b=2&a=1` compare equal. */
export function normalizeUrl(url: string): string {
  const u = new URL(url, 'http://x')
  const q = [...u.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b))
  return `${u.pathname}${q.length ? `?${new URLSearchParams(q)}` : ''}`
}

export const atRoute = (route: string) => normalizeUrl(`${window.location.pathname}${window.location.search}`) === normalizeUrl(route)

/** Sheets and dialogs slide in with CSS animations: wait for every finite one to finish. */
function animating(): boolean {
  return document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)
}

function visible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false
  const r = el.getBoundingClientRect()
  if (r.width === 0 || r.height === 0) return false
  return typeof el.checkVisibility === 'function' ? el.checkVisibility({ visibilityProperty: true, opacityProperty: false }) : true
}

/**
 * Resolves with the target once the URL matches `route` (so it isn't the previous page's element)
 * and the element exists, is visible and has stopped moving (sheets slide in). Null after 5s.
 * Watches DOM mutations, checking once per animation frame.
 */
export function waitForTarget(id: TourTargetId | null, route: string, opts: { ready?: boolean; timeout?: number } = {}): Promise<HTMLElement | null | 'center'> {
  return new Promise((resolve) => {
    let done = false
    let lastRect = ''
    let frame = 0
    const check = () => {
      frame = 0
      if (!atRoute(route)) return
      if (id === null) return finish('center')
      const el = document.querySelector(tourSelector(id))
      if (!el || !visible(el)) return
      if (opts.ready && !el.hasAttribute('data-tour-ready')) return
      if (animating()) { lastRect = ''; return schedule() }
      const r = el.getBoundingClientRect()
      const key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`
      if (key === lastRect) return finish(el)
      lastRect = key
      schedule() // measure again next frame: the same box twice in a row means it has settled
    }
    const schedule = () => { if (!frame && !done) frame = requestAnimationFrame(check) }
    const observer = new MutationObserver(schedule)
    const poll = setInterval(schedule, 100) // URL changes and transitions don't always mutate the DOM
    const timer = setTimeout(() => finish(null), opts.timeout ?? TIMEOUT_MS)
    function finish(v: HTMLElement | null | 'center') {
      if (done) return
      done = true
      observer.disconnect()
      clearInterval(poll)
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      resolve(v)
    }
    observer.observe(document.body, { childList: true, subtree: true, attributes: true })
    schedule()
  })
}

/** React form of waitForTarget: the element once it's ready, null while waiting or if it never appears. */
export function useTourTarget(id: TourTargetId | null, route: string): HTMLElement | null {
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => {
    let live = true
    void waitForTarget(id, route).then((v) => { if (live) setEl(v instanceof HTMLElement ? v : null) })
    return () => { live = false }
  }, [id, route])
  return el
}

'use client'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'

function mediaStore(query: string) {
  return {
    subscribe(cb: () => void) {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    get: () => window.matchMedia(query).matches,
  }
}

/** A CSS media query as React state. `serverValue` is used for the first (server) render. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const store = mediaStore(query)
  return useSyncExternalStore(store.subscribe, store.get, () => serverValue)
}

export const usePrefersReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)', true)

/** True while the element is within (or near) the viewport. */
export function useInView(ref: RefObject<Element | null>, rootMargin = '64px'): boolean {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? false), { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, rootMargin])
  return inView
}

/** False while the tab is hidden. */
export function usePageVisible(): boolean {
  return useSyncExternalStore(
    (cb) => { document.addEventListener('visibilitychange', cb); return () => document.removeEventListener('visibilitychange', cb) },
    () => document.visibilityState === 'visible',
    () => true,
  )
}

/**
 * FLIP animation for a reordered list: after each render, every item that moved slides from its old
 * spot to its new one (200ms, the house easing). Positions are offsetTop, so page scroll doesn't count.
 * Returns a ref callback to put on each item, keyed by a stable id.
 */
export function useFlipList(reduced: boolean) {
  const nodes = useRef(new Map<string, HTMLElement>())
  const last = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    for (const [key, el] of nodes.current) {
      const top = el.offsetTop
      const before = last.current.get(key)
      if (!reduced && before !== undefined && before !== top) {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'translateY(0)' }], { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' })
      }
      last.current.set(key, top)
    }
  })
  // New callbacks each render make React detach and re-attach them; keep the last position across that.
  return (key: string) => (el: HTMLElement | null) => { if (el) nodes.current.set(key, el); else nodes.current.delete(key) }
}

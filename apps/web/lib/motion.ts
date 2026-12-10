'use client'
import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react'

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

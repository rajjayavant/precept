'use client'
import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
const KEY = 'hr-theme' // namespaced: other apps on localhost:3000 share this origin's storage

/** Runs in <head> before paint: stored choice, else the OS setting. Dark if neither. */
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('${KEY}');var t=s==='light'||s==='dark'?s:(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');var c=document.documentElement.classList;c.remove('dark','light');c.add(t);}catch(e){document.documentElement.classList.add('dark')}})()`

const listeners = new Set<() => void>()
const current = (): Theme => (document.documentElement.classList.contains('light') ? 'light' : 'dark')

function apply(theme: Theme) {
  const c = document.documentElement.classList
  c.remove('dark', 'light')
  c.add(theme)
  listeners.forEach((l) => l())
}

export function setTheme(theme: Theme) {
  try { localStorage.setItem(KEY, theme) } catch { /* private mode: still switch for this visit */ }
  apply(theme)
}

/** Follow OS changes until the user picks a theme. */
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
    try { if (localStorage.getItem(KEY)) return } catch { /* ignore */ }
    apply(e.matches ? 'light' : 'dark')
  })
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const theme = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
    current,
    () => 'dark' as Theme,
  )
  return [theme, setTheme]
}

'use client'
import { createContext, useContext } from 'react'
import type { TourProgress } from '@/lib/tour/storage'
import type { FlatStep, TourStepDef } from '@/lib/tour/tours'

export interface ActiveTour { steps: FlatStep[]; index: number }

/** What each Joyride step carries for the tooltip. */
export interface TourStepData { flat: FlatStep; index: number; total: number }

export interface TourContextValue {
  /** The running tour, or null. Set as soon as a tour starts, while its first target loads. */
  active: ActiveTour | null
  /** The step whose tooltip is on screen (null while moving between steps). */
  shownStep: TourStepDef | null
  /** The step being shown or being prepared (its page and target are loading). */
  currentStep: TourStepDef | null
  progress: TourProgress
  /** Start the tour. `step` is 1-based; `opener` gets focus back when it ends. */
  start: (opts?: { step?: number; opener?: HTMLElement | null }) => void
  next: () => void
  back: () => void
  /** Leave the tour: 'skip' (Skip tour) or 'exit' (close button or Esc). Progress keeps the step for Resume. */
  exit: (reason: 'skip' | 'exit') => void
  dismissWelcome: (forever: boolean) => void
  resetProgress: () => void
}

export const TourContext = createContext<TourContextValue | null>(null)

export function useTour(): TourContextValue {
  const ctx = useContext(TourContext)
  if (!ctx) throw new Error('useTour must be used inside <TourProvider>')
  return ctx
}

/** True while any tour runs: save, apply and activate buttons are disabled then. */
export const useTourRunning = () => useContext(TourContext)?.active != null

/** The step on screen, for pages that react to it (the edit form fills a field, runs a preview). */
export const useTourStep = () => useContext(TourContext)?.currentStep ?? null

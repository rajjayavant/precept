// Tour progress in localStorage under one versioned key. Bump the version to re-show the welcome
// dialog to everyone after a big change to the tours.
export const TOUR_STORAGE_KEY = 'precept.tour.v1'

export interface TourProgress {
  /** Tour ids finished to the last step. */
  completed: string[]
  /** The welcome dialog was answered ("Take the tour", or "Don't show again"). */
  dismissed: boolean
  /** The last step shown of an unfinished run, to offer "Resume tour from step N?". */
  last: { run: string; index: number } | null
}

export const EMPTY_PROGRESS: TourProgress = { completed: [], dismissed: false, last: null }

export function readProgress(): TourProgress {
  if (typeof window === 'undefined') return EMPTY_PROGRESS
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(TOUR_STORAGE_KEY) ?? 'null')
    if (typeof raw !== 'object' || raw === null) return EMPTY_PROGRESS
    const r = raw as Partial<TourProgress>
    return {
      completed: Array.isArray(r.completed) ? r.completed.filter((x): x is string => typeof x === 'string') : [],
      dismissed: r.dismissed === true,
      last: r.last && typeof r.last.run === 'string' && typeof r.last.index === 'number' ? r.last : null,
    }
  } catch {
    return EMPTY_PROGRESS
  }
}

export function writeProgress(next: TourProgress): TourProgress {
  try { window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(next)) } catch { /* private mode: progress just isn't kept */ }
  return next
}

export function updateProgress(patch: (p: TourProgress) => TourProgress): TourProgress {
  return writeProgress(patch(readProgress()))
}

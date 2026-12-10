import type { ISODate } from '@hr/core'

/** The current date in UTC, YYYY-MM-DD. */
export function utcToday(): ISODate {
  return new Date().toISOString().slice(0, 10)
}

/** APP_TODAY pins "today" (stable demos and tests); otherwise the current UTC date. */
export function resolveToday(appToday: string | undefined): ISODate {
  return appToday && /^\d{4}-\d{2}-\d{2}$/.test(appToday) ? appToday : utcToday()
}

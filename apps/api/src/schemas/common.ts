import { z } from 'zod'

const ISO = /^\d{4}-\d{2}-\d{2}$/

/** A real calendar date in YYYY-MM-DD form. */
export const isoDate = z.string().regex(ISO, 'Use YYYY-MM-DD').refine((s) => {
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}, 'Not a real date')

export const id = z.string().min(1).max(100)
export const actorId = id.default('usr_hr')

export const dateQuery = z.object({ date: isoDate.optional() })

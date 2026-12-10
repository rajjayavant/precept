import { ApiError } from './api'

/** API validation details → { fieldName: message }. Handles zod issues ({ path }) and engine errors ({ field }). */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return {}
  const out: Record<string, string> = {}
  for (const d of error.details as unknown[]) {
    if (typeof d !== 'object' || d === null) continue
    const item = d as { field?: unknown; path?: unknown; message?: unknown }
    const raw = typeof item.field === 'string' ? item.field : Array.isArray(item.path) ? item.path.map(String).join('.') : typeof item.path === 'string' ? item.path : ''
    const key = raw.split('.').filter((p) => !/^\d+$/.test(p)).at(-1) ?? ''
    if (key && typeof item.message === 'string' && !out[key]) out[key] = item.message
  }
  return out
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

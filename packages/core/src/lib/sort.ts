// Deterministic ordering. Never use localeCompare: its result depends on the runtime's locale.

export type Comparator<T> = (a: T, b: T) => number
type SortKey = string | number | boolean | null

export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function compareNumbers(a: number, b: number): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function compareKeys(a: SortKey, b: SortKey): number {
  if (a === b) return 0
  if (a === null) return 1 // nulls last
  if (b === null) return -1
  if (typeof a === 'number' && typeof b === 'number') return compareNumbers(a, b)
  return compareStrings(String(a), String(b))
}

/** Comparator from a key function; nulls sort last. */
export function byKey<T>(key: (item: T) => SortKey): Comparator<T> {
  return (a, b) => compareKeys(key(a), key(b))
}

/** Chain comparators: the first non-zero result wins. */
export function thenBy<T>(...comparators: Comparator<T>[]): Comparator<T> {
  return (a, b) => {
    for (const c of comparators) {
      const r = c(a, b)
      if (r !== 0) return r
    }
    return 0
  }
}

/** A sorted copy; the input is never mutated. Array.prototype.sort is stable. */
export function sortedBy<T>(items: readonly T[], ...comparators: Comparator<T>[]): T[] {
  return [...items].sort(thenBy(...comparators))
}

/** Unique values, sorted. Drops null and undefined. */
export function uniqueSorted(values: Iterable<string | null | undefined>): string[] {
  const set = new Set<string>()
  for (const v of values) if (v !== null && v !== undefined) set.add(v)
  return [...set].sort(compareStrings)
}

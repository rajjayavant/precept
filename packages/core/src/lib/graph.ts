// Cycle detection over a directed graph given as adjacency lists.
import { compareStrings } from './sort'

export type Edges = ReadonlyMap<string, readonly string[]>

/** A path start -> ... -> start if `start` is on a cycle, else null. Deterministic: neighbours in sorted order. */
export function findCycle(start: string, edges: Edges): string[] | null {
  const visited = new Set<string>()
  const walk = (node: string, path: string[]): string[] | null => {
    const next = [...(edges.get(node) ?? [])].sort(compareStrings)
    for (const n of next) {
      if (n === start) return [...path, n]
      if (visited.has(n)) continue
      visited.add(n)
      const found = walk(n, [...path, n])
      if (found) return found
    }
    return null
  }
  return walk(start, [start])
}

/** Every node that lies on at least one cycle. */
export function cyclicNodes(edges: Edges): Set<string> {
  const result = new Set<string>()
  for (const node of edges.keys()) if (findCycle(node, edges)) result.add(node)
  return result
}

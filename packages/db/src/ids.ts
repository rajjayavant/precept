// Ids without a dependency. newId is time-sortable; stableId is derived from content
// (used for the generated seed so regenerating gives an identical file).

let counter = 0

/** e.g. chg_mj1x2k3l0001a9f3k2: base-36 time, a per-process counter, then randomness. */
export function newId(prefix: string, now: number = Date.now()): string {
  counter = (counter + 1) % 36 ** 4
  const random = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0
  return `${prefix}_${now.toString(36).padStart(9, '0')}${counter.toString(36).padStart(4, '0')}${random.toString(36).padStart(7, '0')}`
}

/** 64 bits of FNV-1a (two 32-bit lanes), as 13 base-36 chars. Deterministic. */
export function stableId(prefix: string, ...parts: readonly (string | number | null)[]): string {
  const text = parts.map((p) => (p === null ? '\u0000' : String(p))).join('\u001f')
  let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 0x01000193) >>> 0
    b = Math.imul(b ^ c, 0x01000193 + 2) >>> 0
  }
  return `${prefix}_${a.toString(36).padStart(7, '0')}${b.toString(36).padStart(7, '0')}`
}

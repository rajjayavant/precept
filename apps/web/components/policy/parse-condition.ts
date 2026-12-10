// Turns the API's readable `conditionText` back into chips. The text comes from core's
// describeCondition, so its grammar is fixed: leaves joined by " and " / " or ", groups in (…).

export type ConditionNode =
  | { kind: 'leaf'; attribute: string; operator: string; value: string }
  | { kind: 'text'; text: string }
  | { kind: 'group'; joiner: 'and' | 'or'; parts: ConditionNode[]; negated: boolean }

const OPS = [
  'is not one of', 'is one of', 'is on or after', 'is on or before', 'is at least', 'is at most', 'is more than',
  'is less than', 'is after', 'is before', 'is not empty', 'is empty', 'is not', 'is',
]
const LEAF = new RegExp(`^(.+?) (${OPS.join('|')})(?::)?(?: (.*))?$`)

function splitTop(s: string): { parts: string[]; joiner: 'and' | 'or' } | null {
  let depth = 0, quoted = false, start = 0
  const parts: string[] = []
  let joiner: 'and' | 'or' | null = null
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '"') quoted = !quoted
    if (quoted) continue
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (depth !== 0) continue
    for (const j of ['and', 'or'] as const) {
      const inOperator = j === 'or' && s.slice(0, i).endsWith(' is on') // "is on or after/before"
      if (!inOperator && s.startsWith(` ${j} `, i) && (joiner === null || joiner === j)) {
        joiner = j
        parts.push(s.slice(start, i))
        start = i + j.length + 2
        i += j.length + 1
      }
    }
  }
  if (joiner === null) return null
  parts.push(s.slice(start))
  return { parts, joiner }
}

const wrapped = (s: string) => {
  if (!s.startsWith('(') || !s.endsWith(')')) return false
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++
    if (s[i] === ')') depth--
    if (depth === 0 && i < s.length - 1) return false
  }
  return true
}

export function parseCondition(input: string): ConditionNode {
  let s = input.trim()
  let negated = false
  if (s.startsWith('not (') && wrapped(s.slice(4))) { negated = true; s = s.slice(4) }
  while (wrapped(s)) s = s.slice(1, -1).trim()
  const split = splitTop(s)
  if (split) return { kind: 'group', joiner: split.joiner, parts: split.parts.map(parseCondition), negated }
  if (negated) return { kind: 'group', joiner: 'and', parts: [parseCondition(s)], negated }
  const group = /^In group "(.*)"$/.exec(s)
  if (group) return { kind: 'leaf', attribute: 'Group', operator: 'is', value: group[1] ?? '' }
  const m = LEAF.exec(s)
  if (m) return { kind: 'leaf', attribute: m[1] ?? s, operator: m[2] ?? '', value: (m[3] ?? '').trim() }
  return { kind: 'text', text: s }
}

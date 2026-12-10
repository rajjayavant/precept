// Split a SQL script into statements on top-level semicolons, respecting quoted strings
// ('it''s; fine'), double-quoted identifiers and -- / /* */ comments.

export function splitSqlStatements(script: string): string[] {
  const out: string[] = []
  let current = ''
  let i = 0
  while (i < script.length) {
    const ch = script[i] ?? ''
    const next = script[i + 1] ?? ''
    if (ch === '-' && next === '-') {
      const end = script.indexOf('\n', i)
      i = end === -1 ? script.length : end + 1
      current += '\n'
      continue
    }
    if (ch === '/' && next === '*') {
      const end = script.indexOf('*/', i + 2)
      i = end === -1 ? script.length : end + 2
      current += ' '
      continue
    }
    if (ch === "'" || ch === '"') {
      let j = i + 1
      while (j < script.length) {
        if (script[j] === ch && script[j + 1] === ch) j += 2 // escaped quote
        else if (script[j] === ch) break
        else j++
      }
      current += script.slice(i, j + 1)
      i = j + 1
      continue
    }
    if (ch === ';') {
      if (current.trim()) out.push(current.trim())
      current = ''
      i++
      continue
    }
    current += ch
    i++
  }
  if (current.trim()) out.push(current.trim())
  return out
}

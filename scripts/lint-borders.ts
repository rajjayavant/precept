// Border and radius lint for apps/web: `bun run lint:borders`. Also runs inside `bun test`
// (scripts/lint-borders.test.ts), so a stray border colour or radius fails the suite.
//
// Allowed:
//   border colours  only the tokens: border (default), border-subtle, border-control,
//                   plus state colours (danger for invalid fields, blue for the static beam) and transparent
//   border widths   1px only; 2px lives in the focus outline and the nav indicator, which aren't borders
//   radius          rounded-sm 6 · md 8 · lg 12 · xl/2xl 16 · full, rounded-none,
//                   rounded-[inherit] and rounded-[calc(var(--radius-…) …)] for concentric corners
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

export interface Violation { file: string; line: number; rule: string; match: string }

const SIDES = '(?:-[xytrbles])?'
const PREFIX = String.raw`(?<=^|[\s"'\x60{(!:])`
const RULES: { rule: string; re: RegExp }[] = [
  {
    rule: 'raw border colour (use border, border-subtle or border-control)',
    re: new RegExp(String.raw`${PREFIX}(?:border|divide)${SIDES}-(?:\[(?:#|rgb|hsl|oklch|color)[^\]]*\]|(?:white|black|zinc|neutral|gray|grey|slate|stone)(?:-\d{2,3})?(?:/\d+)?)(?![\w-])`, 'g'),
  },
  {
    rule: 'border wider than 1px (2px is only for the focus ring and nav indicator)',
    re: new RegExp(String.raw`${PREFIX}(?:border|divide)${SIDES}-(?:[2-9]|\[(?:[2-9]|\d{2,})(?:\.\d+)?px\])(?![\w-])`, 'g'),
  },
  {
    rule: 'radius outside the scale (sm 6, md 8, lg 12, xl 16, full)',
    // Sides (rounded-t-xl) are part of the allowed token, so the engine can't backtrack past them.
    re: new RegExp(String.raw`${PREFIX}rounded(?:-(?!(?:(?:tl|tr|bl|br|ss|se|es|ee|[tblrse])-)?(?:none|sm|md|lg|xl|2xl|full|\[inherit\]|\[calc\(var\(--radius-[^\]]*\])(?![\w-]))[\w\[\]().%-]+|(?=[\s"'\x60}!]|$))`, 'g'),
  },
]

/** CSS: raw colours in border declarations outside custom-property definitions. */
const CSS_RAW = /^\s*(?!--)[\w-]*border[\w-]*\s*:[^;]*(?:#[0-9a-f]{3,8}\b|rgba?\(|hsla?\()/i

const isComment = (line: string) => /^\s*(?:\/\/|\/\*|\*|\{\/\*)/.test(line)

export function lintSource(file: string, source: string): Violation[] {
  const out: Violation[] = []
  source.split('\n').forEach((text, i) => {
    if (isComment(text)) return
    if (file.endsWith('.css')) {
      if (CSS_RAW.test(text)) out.push({ file, line: i + 1, rule: 'raw colour in a CSS border (use a token)', match: text.trim() })
      return
    }
    for (const { rule, re } of RULES) {
      for (const m of text.matchAll(re)) out.push({ file, line: i + 1, rule, match: m[0] })
    }
  })
  return out
}

const SKIP = new Set(['node_modules', '.next', '.next-e2e', 'e2e', 'public', 'assets', 'test-results'])

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, acc)
    else if (/\.(tsx?|css)$/.test(name) && !/\.(test|e2e)\.tsx?$/.test(name)) acc.push(path)
  }
  return acc
}

export function lintBorders(webRoot: string): Violation[] {
  return walk(webRoot).flatMap((path) => lintSource(relative(webRoot, path), readFileSync(path, 'utf8')))
}

if (import.meta.main) {
  const root = join(import.meta.dir, '..', 'apps', 'web')
  const found = lintBorders(root)
  for (const v of found) console.log(`apps/web/${v.file}:${v.line}  ${v.rule}: ${v.match}`)
  if (found.length > 0) {
    console.log(`\n${found.length} border or radius ${found.length === 1 ? 'problem' : 'problems'}.`)
    process.exit(1)
  }
  console.log('Borders and radii: OK')
}

import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { lintBorders, lintSource } from './lint-borders'

const rules = (src: string, file = 'x.tsx') => lintSource(file, src).map((v) => v.match)

describe('lint:borders', () => {
  test('apps/web follows the border, radius and surface system', () => {
    const found = lintBorders(join(import.meta.dir, '..', 'apps', 'web'))
    expect(found.map((v) => `${v.file}:${v.line} ${v.match}`)).toEqual([])
  })

  test('flags raw border colours', () => {
    expect(rules('<div className="border border-[#242728]" />')).toEqual(['border-[#242728]'])
    expect(rules('<div className="border-white/10 hover:border-zinc-700 divide-gray-200" />')).toEqual(['border-white/10', 'border-zinc-700', 'divide-gray-200'])
    expect(rules('<div className="border-t border-black/5" />')).toEqual(['border-black/5'])
  })

  test('allows the token borders and state colours', () => {
    expect(rules('<div className="border border-subtle divide-y divide-subtle border-control aria-invalid:border-danger border-transparent" />')).toEqual([])
  })

  test('flags borders wider than 1px', () => {
    expect(rules('<div className="border-2 border-t-4 border-[3px]" />')).toEqual(['border-2', 'border-t-4', 'border-[3px]'])
    expect(rules('<div className="border border-[1px] outline-2" />')).toEqual([])
  })

  test('flags radii outside the scale', () => {
    expect(rules('<div className="rounded rounded-[5px] rounded-3xl rounded-xs" />')).toEqual(['rounded', 'rounded-[5px]', 'rounded-3xl', 'rounded-xs'])
    expect(rules('<div className="rounded-t-[10px]" />')).toEqual(['rounded-t-[10px]'])
  })

  test('allows the scale, sides, inherit and concentric calc()', () => {
    expect(rules('<div className="rounded-sm rounded-md rounded-lg rounded-xl rounded-2xl rounded-full rounded-none rounded-t-xl rounded-bl-md" />')).toEqual([])
    expect(rules('<div className="rounded-[inherit] rounded-[calc(var(--radius-card)-8px)] max-sm:rounded-none data-[x=y]:rounded-md!" />')).toEqual([])
  })

  test('ignores comments and checks CSS border declarations', () => {
    expect(rules('// a rounded rect with border-2')).toEqual([])
    expect(lintSource('a.css', '  border: 1px solid #333;\n  --border: rgba(0,0,0,.1);\n  border-color: var(--border);')).toHaveLength(1)
  })
})

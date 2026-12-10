import { describe, expect, test } from 'bun:test'
import { newId, splitSqlStatements, stableId, toSqlScript } from '../src/index'

describe('splitSqlStatements', () => {
  test('splits on top-level semicolons only', () => {
    const script = `-- comment; with semicolon
CREATE TABLE t (a TEXT); /* block; comment */
INSERT INTO t VALUES ('it''s; fine');
INSERT INTO t VALUES ("x;y")`
    expect(splitSqlStatements(script)).toEqual([
      'CREATE TABLE t (a TEXT)',
      "INSERT INTO t VALUES ('it''s; fine')",
      'INSERT INTO t VALUES ("x;y")',
    ])
  })

  test('toSqlScript inlines and escapes parameters', () => {
    expect(toSqlScript([{ sql: 'INSERT INTO t VALUES (?, ?, ?, ?)', params: ["O'Brien; x", 3, null, true] }]))
      .toBe("INSERT INTO t VALUES ('O''Brien; x', 3, NULL, 1);\n")
  })
})

describe('ids', () => {
  test('newId is prefixed and time-sortable', () => {
    const a = newId('chg', 1_000_000), b = newId('chg', 2_000_000)
    expect(a.startsWith('chg_')).toBe(true)
    expect(a < b).toBe(true)
    expect(newId('x')).not.toBe(newId('x'))
  })

  test('stableId is deterministic and content-sensitive', () => {
    expect(stableId('asg', 'a', 1, null)).toBe(stableId('asg', 'a', 1, null))
    expect(stableId('asg', 'a', 1, null)).not.toBe(stableId('asg', 'a', 1, 'null'))
    expect(stableId('asg', 'ab', 'c')).not.toBe(stableId('asg', 'a', 'bc'))
  })
})

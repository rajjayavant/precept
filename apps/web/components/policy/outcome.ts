import type { RuleCheck } from '@hr/core'

/** A rule's outcome in plain words, naming the rule that beat or blocked it. */
export function outcomeText(check: RuleCheck, all: RuleCheck[]): string {
  const winner = all.find((c) => c.outcome === 'won')
  const blocker = all.find((c) => c.outcome === 'blocking')
  switch (check.outcome) {
    case 'won': return 'Applies'
    case 'outranked': return winner ? `Outranked by ${winner.ruleName}` : 'Outranked by a higher-priority rule'
    case 'blocked': return blocker ? `Blocked by ${blocker.ruleName}` : 'Blocked by an exclusion'
    case 'blocking': return 'Blocks this policy'
    case 'no_match': return "Didn't match"
    case 'not_in_effect': return 'Not in effect on this date'
  }
}

/** "Work state is CA (actual: CA)" → text and actual value, so the actual can be shown in mono. */
export function splitCheck(text: string): { text: string; actual: string | null } {
  const m = /^(.*) \(actual: (.*)\)$/.exec(text)
  return m ? { text: m[1] ?? text, actual: m[2] ?? null } : { text, actual: null }
}

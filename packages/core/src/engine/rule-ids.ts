// Ids for rule versions, shared by the API (saving) and the engine (reordering creates versions).
import type { Id } from '../types/domain'

/** "rule_exec_vacation_v3". A key that already starts with "rule_" is not prefixed twice. */
export function ruleVersionId(ruleKey: Id, version: number): Id {
  return `rule_${ruleKey.replace(/^rule_/, '')}_v${version}`
}

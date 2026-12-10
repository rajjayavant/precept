import type { CheckResult } from '@hr/core'
import { CircleCheck, CircleX } from 'lucide-react'
import { splitCheck } from './outcome'

/** One condition check: icon plus words ("Passed" / "Didn't pass"), the readable text, the actual value in mono. */
export function RuleCheckRow({ check }: { check: CheckResult }) {
  const { text, actual } = splitCheck(check.text)
  const Icon = check.passed ? CircleCheck : CircleX
  return (
    <li className="flex items-start gap-2 py-1 text-caption">
      <Icon aria-hidden className={check.passed ? 'mt-0.5 size-4 shrink-0 text-success' : 'mt-0.5 size-4 shrink-0 text-fg-muted'} />
      <span className="min-w-0 flex-1">
        <span className="sr-only">{check.passed ? 'Passed: ' : "Didn't pass: "}</span>
        <span className={check.passed ? 'text-fg' : 'text-fg-2'}>{text}</span>
        {actual !== null && <span className="ml-2 font-mono text-[12px] whitespace-nowrap text-fg-muted">actual: {actual}</span>}
      </span>
    </li>
  )
}

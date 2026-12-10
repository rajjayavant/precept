'use client'
import type { ResolvedPolicy } from '@hr/core'
import { Beam } from '@/components/brand/Beam'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { RuleCheckCard } from './RuleCheckCard'
import { ViaBadge } from './ViaBadge'

/** "Why?" button and the right-side sheet explaining one policy (full screen on phones). */
export function WhySheet({ policy, employeeName }: { policy: ResolvedPolicy; employeeName: string }) {
  const checks = policy.explanation.ruleChecks
  const winner = checks.find((c) => c.outcome === 'won')
  const others = checks.filter((c) => c !== winner)
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="xs" className="text-blue hover:text-blue" aria-label={`Why does ${employeeName} have ${policy.policyName}?`}>
          Why?
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto border-l bg-surface-1/95 backdrop-blur-[16px] sm:max-w-lg sm:rounded-l-2xl">
        <SheetHeader className="border-b p-5 pr-12">
          <p className="text-micro text-fg-muted">{policy.categoryLabel}</p>
          <SheetTitle className="flex flex-wrap items-center gap-2 text-section">{policy.policyName} <ViaBadge via={policy.via} /></SheetTitle>
          <SheetDescription className="text-body text-fg-2">{policy.explanation.summary}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 p-5">
          <section aria-labelledby="why-decided">
            <h3 id="why-decided" className="mb-2 text-micro text-fg-muted">Decided by</h3>
            <Beam className="bg-surface-2">
              {winner ? <RuleCheckCard check={winner} all={checks} className="bg-transparent" /> : (
                <div className="p-4">
                  <p className="font-medium">Category default</p>
                  <p className="mt-1 text-caption text-fg-2">No rule matched {employeeName}, so the default for {policy.categoryLabel} applies.</p>
                </div>
              )}
            </Beam>
          </section>
          {others.length > 0 && (
            <section aria-labelledby="why-others">
              <h3 id="why-others" className="mb-2 text-micro text-fg-muted">Other rules for {policy.categoryLabel}, in priority order</h3>
              <ul className="space-y-2">{others.map((c) => <li key={c.ruleId}><RuleCheckCard check={c} all={checks} /></li>)}</ul>
            </section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

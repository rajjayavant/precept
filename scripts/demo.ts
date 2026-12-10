// `bun run demo`: a readable walkthrough against the running API (start it with `bun run dev`).
import type { AssignmentDiff, ChangeLogEntry, Explanation, ResolveResult, ResolvedPolicy, TimeTrigger } from "@hr/core";

const API = process.env.API_URL ?? "http://localhost:8787";
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;
let step = 0;
const heading = (title: string) => console.log(`\n${bold(`${++step}. ${title}`)}\n${"─".repeat(72)}`);

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  const json: unknown = await res.json();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(json)}`);
  return json as T;
}
const policies = (id: string, date?: string) => call<ResolveResult>("GET", `/employees/${id}/policies${date ? `?date=${date}` : ""}`);
const inCategory = (r: ResolveResult, key: string) => r.policies.filter((p) => p.categoryKey === key);

function compare(a: ResolveResult, b: ResolveResult, keys?: string[]) {
  const labels = new Map([...a.policies, ...b.policies].map((p) => [p.categoryKey, p.categoryLabel]));
  for (const [key, label] of labels) {
    if (keys && !keys.includes(key)) continue;
    const before = inCategory(a, key).map((p) => p.policyName).join(", ") || "—";
    const after = inCategory(b, key).map((p) => p.policyName).join(", ") || "—";
    if (before !== after) console.log(`  ${label.padEnd(22)} ${before.padEnd(24)} → ${after}`);
  }
}
function showExplanation(e: Explanation) {
  console.log(`  ${e.summary}`);
  for (const c of e.ruleChecks) {
    console.log(dim(`    [${c.outcome}] "${c.ruleName}" v${c.version} priority ${c.priority}${c.isOverride ? " (override)" : ""}${c.effect === "exclude" ? " (exclusion)" : ""}`));
    for (const check of c.checks) console.log(dim(`        ${check.passed ? "✓" : "✗"} ${check.text}`));
  }
}
function showDiff(d: AssignmentDiff) {
  console.log(`  ${d.name}, from ${d.effectiveFrom}:`);
  for (const s of d.switched) console.log(`    switch ${s.to.categoryLabel}: ${s.from.policyName} → ${s.to.policyName}`);
  for (const p of d.gained) console.log(`    gain   ${p.policyName} (${p.categoryLabel})`);
  for (const p of d.lost) console.log(`    lose   ${p.policyName} (${p.categoryLabel})`);
}

const { today } = await call<{ today: string }>("GET", "/health").catch(() => {
  console.error(`Cannot reach the API at ${API}. Start it with \`bun run dev\`.`);
  process.exit(1);
});
console.log(bold(`Policy assignment demo`) + dim(`  (API ${API}, today ${today})`));

heading("Priya relocated from Mumbai to San Francisco on 2026-06-01");
const [feb, now] = await Promise.all([policies("emp_priya", "2026-02-01"), policies("emp_priya")]);
console.log(dim(`  category               on 2026-02-01               on ${today}`));
compare(feb, now);
console.log(dim("  Past dates resolve against her Mumbai record, today against San Francisco."));

heading("Maya (CEO, EXEC, California) gets Exec Vacation. Why?");
const maya = await policies("emp_maya");
const vacation = inCategory(maya, "time_off.vacation")[0] as ResolvedPolicy;
showExplanation(vacation.explanation);

heading("Arjun is a contractor: a manual override and a blocked app");
const arjun = await policies("emp_arjun");
const pay = inCategory(arjun, "pay_schedule")[0] as ResolvedPolicy;
console.log(`  Pay schedule: ${pay.explanation.summary}`);
console.log("  GitHub (he is in Engineering, but does not have it):");
showExplanation(await call<Explanation>("GET", "/employees/emp_arjun/policies/pol_app_github/explain"));

heading("Preview: move Sofia from Austin, TX to Los Angeles, CA (nothing is saved)");
const sofia = await call<{ record: { workState: string | null } }>("GET", "/employees/emp_sofia");
const move = { workState: "CA", workCity: "Los Angeles", homeState: "CA", changeNote: "Relocated to Los Angeles" };
if (sofia.record.workState === "CA") {
  console.log(dim("  Sofia already works in CA: this demo has run before. `bun run stop && bun run db:reset` to replay it."));
} else {
  const diffs = await call<AssignmentDiff[]>("POST", "/preview", { change: { type: "employee_updated", employeeId: "emp_sofia", changes: move, effectiveFrom: today } });
  diffs.forEach(showDiff);

  heading("Apply it: one change, and the assignment writes it caused");
  const saved = await call<{ change: ChangeLogEntry; writes: { opened: unknown[]; closed: unknown[]; removed: unknown[] } }>(
    "PATCH", "/employees/emp_sofia", { changes: move, effectiveFrom: today, actorId: "usr_hr" });
  console.log(`  change ${saved.change.changeId}: ${saved.change.objectType} ${saved.change.objectId} ${saved.change.action} by ${saved.change.actorId}`);
  const effects = await call<ChangeLogEntry[]>("GET", `/changes/${saved.change.changeId}/effects`);
  const cats = await call<{ policies: { policyId: string; name: string }[] }[]>("GET", "/categories");
  const policyName = new Map(cats.flatMap((c) => c.policies.map((p) => [p.policyId, p.name] as const)));
  const policyOf = (v: unknown) => (typeof v === "object" && v !== null && "policyId" in v ? policyName.get(String(v.policyId)) : undefined) ?? "?";
  for (const e of effects) {
    const what = e.action === "assigned" ? `${policyOf(e.after)} from ${today}` : `${policyOf(e.before)}: ${e.note ?? ""}`;
    console.log(`    ${e.action.padEnd(10)} ${what} ${dim(`(caused by ${e.causedBy})`)}`);
  }
}

heading("Time passes: the daily job from 2026-12-10 to 2026-12-20");
const run = await call<{ triggers: TimeTrigger[]; writes: { opened: unknown[] } }>("POST", "/reconcile/time", { from: "2026-12-10", to: "2026-12-20" });
for (const t of run.triggers) console.log(`  ${t.date}  ${t.reason}  ${dim(t.employeeIds.join(", "))}`);
for (const [id, day] of [["emp_tom", "2026-12-15"], ["emp_sofia", "2026-12-20"]] as const) {
  const prev = new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const [a, b] = await Promise.all([policies(id, prev), policies(id, day)]);
  console.log(`  ${b.name}, ${prev} → ${day}:`);
  compare(a, b, ["time_off.vacation", "benefit.retirement"]);
}
console.log(dim(run.writes.opened.length > 0
  ? `  Wrote ${run.writes.opened.length} new assignments.`
  : `  Nothing written yet: today is ${today}, and assignments are only stored up to today. When the job runs on those dates it records the switches (covered by the API tests).`));
console.log();

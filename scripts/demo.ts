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
    const before = inCategory(a, key).map((p) => p.policyName).join(", ") || "none";
    const after = inCategory(b, key).map((p) => p.policyName).join(", ") || "none";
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

const WEB = process.env.WEB_URL ?? "http://localhost:3000";
interface WriteResult { change: ChangeLogEntry; writes: { opened: unknown[]; closed: unknown[]; removed: unknown[] } }
interface ChangeDetail { entry: { sentence: string; fields: { label: string; before: string; after: string }[] }; effects: { people: { summary: string; switched: unknown[]; gained: unknown[]; lost: unknown[] }[] } }
let reorderChange: string | null = null;

heading("Groups: add Tom to the pilot program, and he gains Notion AI");
const pilot = await call<{ employeeId: string }[]>("GET", "/groups/pilot-program/members");
if (pilot.some((m) => m.employeeId === "emp_tom")) {
  console.log(dim("  Tom is already in the pilot program: this demo has run before."));
} else {
  const picks = { include: ["emp_tom"], exclude: [], remove: [], effectiveFrom: today };
  const diffs = await call<AssignmentDiff[]>("POST", "/preview", { change: { type: "group_picks_changed", groupId: "pilot-program", actorId: "usr_hr", ...picks } });
  diffs.forEach(showDiff);
  const saved = await call<WriteResult>("POST", "/groups/pilot-program/picks", { ...picks, actorId: "usr_hr" });
  console.log(dim(`  Applied: ${saved.writes.opened.length} assignment opened, linked to change ${saved.change.changeId}.`));
}

heading("Rules: put Senior Vacation above Exec Vacation, and the exec in California switches");
const [vacationRules] = await call<{ rules: { ruleKey: string; name: string; priority: number; status: string }[] }[]>("GET", "/rules?category=time_off.vacation");
const order = (vacationRules?.rules ?? []).filter((r) => r.status === "active").map((r) => `${r.priority} ${r.name}`);
console.log(`  Now:   ${order.join(", ")}`);
if (order[0]?.endsWith("Senior Vacation")) {
  console.log(dim("  Senior Vacation is already first: this demo has run before."));
} else {
  const reorder = { categoryKey: "time_off.vacation", isOverride: false, order: ["senior_vacation", "exec_vacation"], effectiveFrom: today };
  const diffs = await call<AssignmentDiff[]>("POST", "/preview", { change: { type: "rules_reordered", ...reorder } });
  diffs.forEach(showDiff);
  const saved = await call<WriteResult>("POST", "/rules/reorder", { ...reorder, actorId: "usr_admin" });
  reorderChange = saved.change.changeId;
  console.log(`  After: 10 Senior Vacation, 20 Execs get Exec Vacation ${dim("(new rule versions from " + today + ")")}`);
}

heading("Activity: the reorder as HR sees it");
const feed = await call<{ entries: { changeId: string; sentence: string; kind: string }[] }>("GET", "/changes?limit=10");
const target = reorderChange ?? feed.entries.find((e) => e.kind === "reorder")?.changeId ?? feed.entries[0]?.changeId;
if (target) {
  const detail = await call<ChangeDetail>("GET", `/changes/${target}`);
  console.log(`  ${detail.entry.sentence}`);
  for (const f of detail.entry.fields) console.log(dim(`    ${f.label}: ${f.before} → ${f.after}`));
  const moved = detail.effects.people.filter((p) => p.switched.length + p.gained.length + p.lost.length > 0)
  for (const p of moved) console.log(`    ${p.summary}`);
  const kept = detail.effects.people.length - moved.length;
  if (kept > 0) console.log(dim(`    ${kept} more people keep their policy, now recorded under the new rule version.`));
  console.log(dim(`  Open it: ${WEB}/activity/${target}`));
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

heading("The daily update runs by itself (on start, every 15 minutes on Bun, a nightly cron on Workers)");
const daily = await call<{ run: { fromDate: string; toDate: string; employeesSynced: number } | null; skipped: boolean }>("POST", "/jobs/daily/run");
console.log(daily.skipped
  ? `  Already ran today (${daily.run?.fromDate} → ${daily.run?.toDate}): running it again changes nothing.`
  : `  Ran ${daily.run?.fromDate} → ${daily.run?.toDate}: ${daily.run?.employeesSynced ?? 0} people updated.`);
const setup = await call<{ checks: { ok: boolean; title: string }[] }>("GET", "/setup/status");
console.log("  Setup checklist:");
for (const c of setup.checks) console.log(`    ${c.ok ? "✓" : "✗"} ${c.title}`);

heading("See it in the dashboard: the guided tour");
console.log(`  Open ${WEB}/employees?tour=intro for the six-step tour.`);
console.log(dim("  The tour never saves anything. Replay it from Help in the top bar."));
console.log();

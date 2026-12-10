// `bun run dev`: apply local D1 migrations, seed, then run api + web together.
// Ctrl-C (or `bun run stop` from another terminal) shuts both down.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import {
  PID_FILE, SERVICES, STATE_DIR, describePid, isAlive, killGroup, groupAlive,
  listenersOn, readPidFile, sleep, type ServiceName,
} from "./lib";

const env = {
  ...process.env,
  WRANGLER_SEND_METRICS: "false",
  NEXT_TELEMETRY_DISABLED: "1",
  FORCE_COLOR: "1",
};

function fail(msg: string): never {
  console.error(`\n[dev] ${msg}`);
  process.exit(1);
}

// 1. Refuse to start twice or onto busy ports.
const existing = readPidFile();
if (existing && isAlive(existing.dev)) fail("Already running. Run `bun run stop` first.");
for (const [name, svc] of Object.entries(SERVICES)) {
  const pids = listenersOn(svc.port);
  if (pids.length) {
    const who = pids.map((p) => `${p} (${describePid(p).cmd})`).join(", ");
    fail(`Port ${svc.port} for ${name} is in use by ${who}. Run \`bun run stop\` or free the port.`);
  }
}

// 2. Local database: migrations, then idempotent seed. CI=1 skips wrangler's confirm prompt.
for (const script of ["db:migrate", "db:seed"]) {
  console.log(`[dev] ${script}`);
  const r = spawnSync("bun", ["run", script], {
    cwd: SERVICES.api.cwd,
    stdio: "inherit",
    env: { ...env, CI: "1" },
  });
  if (r.status !== 0) fail(`${script} failed (exit ${r.status}).`);
}

// 3. Start both servers, each in its own process group so stop can kill the whole tree.
const children: Record<ServiceName, ChildProcess> = {} as never;
let shuttingDown = false;

function prefix(name: string, stream: NodeJS.ReadableStream | null, out: NodeJS.WriteStream) {
  let buf = "";
  stream?.on("data", (chunk: Buffer) => {
    buf += chunk.toString();
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) out.write(`[${name}] ${line}\n`);
  });
}

async function shutdown(code: number) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log("\n[dev] stopping api and web…");
  const groups = Object.values(children).map((c) => c.pid!).filter(Boolean);
  for (const g of groups) killGroup(g, "SIGTERM");
  for (let i = 0; i < 50 && groups.some(groupAlive); i++) await sleep(100);
  for (const g of groups) if (groupAlive(g)) killGroup(g, "SIGKILL");
  rmSync(PID_FILE, { force: true });
  console.log("[dev] stopped.");
  process.exit(code);
}

for (const name of Object.keys(SERVICES) as ServiceName[]) {
  const child = spawn("bun", ["run", "dev"], {
    cwd: SERVICES[name].cwd,
    env,
    detached: true, // new process group; pgid === child.pid
    stdio: ["ignore", "pipe", "pipe"],
  });
  prefix(name, child.stdout, process.stdout);
  prefix(name, child.stderr, process.stderr);
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    console.error(`[dev] ${name} exited unexpectedly (code ${code}, signal ${signal}).`);
    void shutdown(1);
  });
  children[name] = child;
}

mkdirSync(STATE_DIR, { recursive: true });
writeFileSync(
  PID_FILE,
  JSON.stringify({ dev: process.pid, api: children.api.pid, web: children.web.pid }, null, 2),
);

process.on("SIGINT", () => void shutdown(0));
process.on("SIGTERM", () => void shutdown(0));
process.on("SIGHUP", () => void shutdown(0));

// 4. Wait until both answer HTTP, then print where to go.
async function waitFor(url: string, timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline && !shuttingDown) {
    try {
      await fetch(url, { signal: AbortSignal.timeout(5000) });
      return true;
    } catch {
      await sleep(500);
    }
  }
  return false;
}

const ready = await Promise.all(
  (Object.keys(SERVICES) as ServiceName[]).map((n) => waitFor(SERVICES[n].url, 120_000)),
);
if (ready.every(Boolean)) {
  console.log(
    `\n[dev] ready\n  web  http://localhost:${SERVICES.web.port}\n  api  http://localhost:${SERVICES.api.port}/health\n` +
      `  stop: Ctrl-C here, or \`bun run stop\` from another terminal\n`,
  );
} else if (!shuttingDown) {
  console.error("[dev] servers did not become ready within 120s; stopping.");
  await shutdown(1);
}

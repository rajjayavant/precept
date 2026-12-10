// `bun run stop`: stop what `bun run dev` started and make sure ports 3000/3001 are free.
import { rmSync } from "node:fs";
import {
  PID_FILE, SERVICES, belongsToRepo, describePid, groupAlive, isAlive, killGroup,
  listenersOn, readPidFile, sleep,
} from "./lib";

const pids = readPidFile();
if (pids) {
  // Ask the dev runner to shut down cleanly; also signal the groups directly
  // in case the runner itself is already gone.
  if (isAlive(pids.dev)) process.kill(pids.dev, "SIGTERM");
  for (const g of [pids.api, pids.web]) killGroup(g, "SIGTERM");
  for (let i = 0; i < 60 && [pids.api, pids.web].some(groupAlive); i++) await sleep(100);
  for (const g of [pids.api, pids.web]) if (groupAlive(g)) killGroup(g, "SIGKILL");
  // Give the runner a moment to finish its own clean exit before forcing it.
  for (let i = 0; i < 30 && isAlive(pids.dev); i++) await sleep(100);
  if (isAlive(pids.dev)) process.kill(pids.dev, "SIGKILL");
  rmSync(PID_FILE, { force: true });
} else {
  console.log("[stop] no pid file; checking ports for leftovers.");
}

// Sweep: anything still on our ports that was started from this repo is a leftover.
let ok = true;
for (const [name, svc] of Object.entries(SERVICES)) {
  for (let i = 0; i < 30 && listenersOn(svc.port).length; i++) {
    for (const pid of listenersOn(svc.port)) if (belongsToRepo(pid)) process.kill(pid, "SIGKILL");
    await sleep(100);
  }
  const left = listenersOn(svc.port);
  if (left.length) {
    ok = false;
    for (const pid of left) {
      console.error(`[stop] port ${svc.port} (${name}) is held by ${pid}: ${describePid(pid).cmd} — not ours, left running.`);
    }
  } else {
    console.log(`[stop] ${name}: port ${svc.port} free`);
  }
}
process.exit(ok ? 0 : 1);

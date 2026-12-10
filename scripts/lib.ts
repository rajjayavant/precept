// Shared helpers for scripts/dev.ts and scripts/stop.ts.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const ROOT = resolve(import.meta.dir, "..");
export const STATE_DIR = join(ROOT, ".dev");
export const PID_FILE = join(STATE_DIR, "pids.json");

export const SERVICES = {
  api: { port: 8787, cwd: join(ROOT, "apps/api"), url: "http://127.0.0.1:8787/health" },
  web: { port: 3000, cwd: join(ROOT, "apps/web"), url: "http://127.0.0.1:3000/" },
} as const;
export type ServiceName = keyof typeof SERVICES;

export interface PidFile {
  dev: number;
  api: number; // also the process-group id of the api tree
  web: number; // also the process-group id of the web tree
}

export function readPidFile(): PidFile | null {
  if (!existsSync(PID_FILE)) return null;
  try {
    return JSON.parse(readFileSync(PID_FILE, "utf8")) as PidFile;
  } catch {
    return null;
  }
}

export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Signal a whole process group (negative pid). Ignores groups that are already gone. */
export function killGroup(pgid: number, signal: NodeJS.Signals): void {
  try {
    process.kill(-pgid, signal);
  } catch {
    /* already gone */
  }
}

export function groupAlive(pgid: number): boolean {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
}

/** PIDs listening on a TCP port (any address). */
export function listenersOn(port: number): number[] {
  const r = spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8" });
  return r.stdout
    .split("\n")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function describePid(pid: number): { cmd: string; cwd: string } {
  const cmd = spawnSync("ps", ["-o", "command=", "-p", String(pid)], { encoding: "utf8" }).stdout.trim();
  const cwdOut = spawnSync("lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], { encoding: "utf8" }).stdout;
  const cwd = cwdOut.split("\n").find((l) => l.startsWith("n"))?.slice(1) ?? "";
  return { cmd, cwd };
}

/** True if the process runs from inside this repo, so it is ours to kill. */
export function belongsToRepo(pid: number): boolean {
  const { cwd } = describePid(pid);
  return cwd === ROOT || cwd.startsWith(ROOT + "/");
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

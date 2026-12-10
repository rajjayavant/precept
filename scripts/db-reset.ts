// `bun run db:reset`: delete ./.data, regenerate seed.sql from the core fixtures, recreate and seed.
import { bootstrapDatabase } from "@hr/db/bun";
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SERVICES, listenersOn } from "./lib";

if (listenersOn(SERVICES.api.port).length > 0) {
  console.error(`[db:reset] The API is running on port ${SERVICES.api.port}. Run \`bun run stop\` first, then reset.`);
  process.exit(1);
}
const dataDir = join(ROOT, ".data");
rmSync(dataDir, { recursive: true, force: true });
const gen = spawnSync("bun", ["run", "--cwd", "packages/db", "seed:generate"], { cwd: ROOT, stdio: "inherit" });
if (gen.status !== 0) process.exit(gen.status ?? 1);
const { db } = await bootstrapDatabase(join(dataDir, "hr.sqlite"));
db.close();
console.log("[db:reset] Fresh database at .data/hr.sqlite");

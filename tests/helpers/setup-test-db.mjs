import { spawnSync } from "node:child_process";
import { getSafeTestDatabaseUrl } from "./db-url-guard.mjs";

process.env.DATABASE_URL = getSafeTestDatabaseUrl();

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  env: process.env,
  shell: process.platform === "win32",
  stdio: "inherit",
});

process.exit(result.status ?? 1);

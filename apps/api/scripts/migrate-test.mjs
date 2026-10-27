#!/usr/bin/env node
// Applies the already-created migrations to the local test database
// (mini_crm_test), the same way `prisma migrate deploy` applies them
// anywhere else. `prisma.config.ts` always reads DATABASE_URL, so this
// temporarily points that at DATABASE_URL_TEST for the child process
// only; it never prints either value.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

config({
  path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  quiet: true,
});

const databaseUrlTest = process.env.DATABASE_URL_TEST;
if (!databaseUrlTest) {
  console.error("DATABASE_URL_TEST must be set in .env");
  process.exit(1);
}

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: databaseUrlTest },
  cwd: fileURLToPath(new URL("..", import.meta.url)),
});

process.exit(result.status ?? 1);

import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { defineConfig } from "vitest/config";

config({
  path: fileURLToPath(new URL("../../.env", import.meta.url)),
  quiet: true,
});

export default defineConfig({
  test: {
    env: { DATABASE_URL: process.env["DATABASE_URL_TEST"] ?? "" },
  },
});

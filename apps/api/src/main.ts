import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { loadConfig } from "./config.ts";
import { buildApp } from "./http/app.ts";

config({
  path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  quiet: true,
});

const appConfig = loadConfig(process.env);
const app = buildApp();

try {
  const address = await app.listen({
    port: appConfig.port,
    host: appConfig.host,
  });
  app.log.info(`Listening on ${address}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

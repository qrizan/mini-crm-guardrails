export interface Config {
  databaseUrl: string;
  port: number;
  host: string;
  sessionSecret: string;
}

const DEFAULT_PORT = 3000;
const DEFAULT_HOST = "127.0.0.1";
const MIN_SESSION_SECRET_LENGTH = 32;

export function loadConfig(env: Record<string, string | undefined>): Config {
  const databaseUrl = env["DATABASE_URL"];
  if (!databaseUrl?.startsWith("mysql://")) {
    throw new Error("DATABASE_URL must be set to a mysql:// URL");
  }

  const port = parsePort(env["PORT"]);
  const host = env["HOST"] ?? DEFAULT_HOST;
  const sessionSecret = parseSessionSecret(env["SESSION_SECRET"]);

  return { databaseUrl, port, host, sessionSecret };
}

function parseSessionSecret(value: string | undefined): string {
  if (!value || value.length < MIN_SESSION_SECRET_LENGTH) {
    throw new Error(
      `SESSION_SECRET must be set to a string of at least ${MIN_SESSION_SECRET_LENGTH} characters`,
    );
  }

  return value;
}

function parsePort(value: string | undefined): number {
  if (value === undefined) {
    return DEFAULT_PORT;
  }

  if (!/^\d+$/.test(value)) {
    throw new Error("PORT must be a whole number between 1 and 65535");
  }

  const port = Number(value);
  if (port < 1 || port > 65535) {
    throw new Error("PORT must be a whole number between 1 and 65535");
  }

  return port;
}

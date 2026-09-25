export interface Config {
  databaseUrl: string;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  return { databaseUrl: env["DATABASE_URL"] ?? "" };
}

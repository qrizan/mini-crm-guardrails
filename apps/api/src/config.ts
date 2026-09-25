export interface Config {
  databaseUrl: string;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const databaseUrl = env["DATABASE_URL"];
  if (!databaseUrl?.startsWith("mysql://")) {
    throw new Error("DATABASE_URL must be set to a mysql:// URL");
  }
  return { databaseUrl };
}

import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const validUrl = "mysql://app:secret@127.0.0.1:3306/mini_crm_dev";

describe("loadConfig", () => {
  it("returns the database url when it is a mysql url", () => {
    expect(loadConfig({ DATABASE_URL: validUrl })).toEqual({
      databaseUrl: validUrl,
    });
  });

  it.each([
    ["missing", {}],
    ["empty", { DATABASE_URL: "" }],
    ["not a mysql url", { DATABASE_URL: "postgres://localhost/db" }],
  ])("throws naming DATABASE_URL when it is %s", (_case, env) => {
    expect(() => loadConfig(env)).toThrow(/DATABASE_URL/);
  });
});

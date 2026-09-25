import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

describe("test environment", () => {
  it("points DATABASE_URL at the test database", () => {
    const { databaseUrl } = loadConfig(process.env);

    expect(new URL(databaseUrl).pathname).toBe("/mini_crm_test");
  });
});

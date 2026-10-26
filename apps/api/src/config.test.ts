import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const validUrl = "mysql://app:secret@127.0.0.1:3306/mini_crm_dev";
const validSessionSecret = "a".repeat(32);
const baseEnv = { DATABASE_URL: validUrl, SESSION_SECRET: validSessionSecret };

describe("loadConfig", () => {
  it("returns the database url when it is a mysql url", () => {
    expect(loadConfig(baseEnv)).toEqual({
      databaseUrl: validUrl,
      port: 3000,
      host: "127.0.0.1",
      sessionSecret: validSessionSecret,
    });
  });

  it.each([
    ["missing", {}],
    ["empty", { DATABASE_URL: "" }],
    ["not a mysql url", { DATABASE_URL: "postgres://localhost/db" }],
  ])("throws naming DATABASE_URL when it is %s", (_case, env) => {
    expect(() =>
      loadConfig({ ...env, SESSION_SECRET: validSessionSecret }),
    ).toThrow(/DATABASE_URL/);
  });

  it.each([
    ["missing", {}],
    ["empty", { SESSION_SECRET: "" }],
    ["shorter than 32 characters", { SESSION_SECRET: "a".repeat(31) }],
  ])("throws naming SESSION_SECRET when it is %s", (_case, env) => {
    expect(() => loadConfig({ DATABASE_URL: validUrl, ...env })).toThrow(
      /SESSION_SECRET/,
    );
  });

  it("uses default port and host when PORT and HOST are not set", () => {
    const config = loadConfig(baseEnv);

    expect(config.port).toBe(3000);
    expect(config.host).toBe("127.0.0.1");
  });

  it("parses PORT and uses HOST when both are set", () => {
    const config = loadConfig({
      ...baseEnv,
      PORT: "4000",
      HOST: "0.0.0.0",
    });

    expect(config.port).toBe(4000);
    expect(config.host).toBe("0.0.0.0");
  });

  it.each([
    ["not a number", "not-a-number"],
    ["zero", "0"],
    ["negative", "-1"],
    ["above 65535", "65536"],
    ["a decimal", "3000.5"],
  ])("throws naming PORT when it is %s", (_case, port) => {
    expect(() => loadConfig({ ...baseEnv, PORT: port })).toThrow(/PORT/);
  });
});

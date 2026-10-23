import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const validUrl = "mysql://app:secret@127.0.0.1:3306/mini_crm_dev";

describe("loadConfig", () => {
  it("returns the database url when it is a mysql url", () => {
    expect(loadConfig({ DATABASE_URL: validUrl })).toEqual({
      databaseUrl: validUrl,
      port: 3000,
      host: "127.0.0.1",
    });
  });

  it.each([
    ["missing", {}],
    ["empty", { DATABASE_URL: "" }],
    ["not a mysql url", { DATABASE_URL: "postgres://localhost/db" }],
  ])("throws naming DATABASE_URL when it is %s", (_case, env) => {
    expect(() => loadConfig(env)).toThrow(/DATABASE_URL/);
  });

  it("uses default port and host when PORT and HOST are not set", () => {
    const config = loadConfig({ DATABASE_URL: validUrl });

    expect(config.port).toBe(3000);
    expect(config.host).toBe("127.0.0.1");
  });

  it("parses PORT and uses HOST when both are set", () => {
    const config = loadConfig({
      DATABASE_URL: validUrl,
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
    expect(() => loadConfig({ DATABASE_URL: validUrl, PORT: port })).toThrow(
      /PORT/,
    );
  });
});

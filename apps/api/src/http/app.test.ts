import { describe, expect, it } from "vitest";
import packageJson from "../../package.json" with { type: "json" };
import { buildApp } from "./app.js";

describe("GET /health", () => {
  it("returns 200 with status ok and the app version", async () => {
    const app = buildApp();

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ status: string; version: string }>();
    expect(body).toEqual({ status: "ok", version: packageJson.version });
    expect(body.version).toMatch(/^\d+\.\d+\.\d+/);

    await app.close();
  });
});

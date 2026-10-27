import { describe, expect, it } from "vitest";
import packageJson from "../../package.json" with { type: "json" };
import { hashPassword } from "../domain/password.js";
import type { UserRecord } from "../application/user.js";
import { buildApp } from "./app.js";

const SESSION_SECRET = "a".repeat(32);

function buildTestApp(users: UserRecord[] = []) {
  return buildApp({
    sessionSecret: SESSION_SECRET,
    findUserByEmail: (email) =>
      Promise.resolve(users.find((u) => u.email === email) ?? null),
    findUserById: (id) =>
      Promise.resolve(users.find((u) => u.id === id) ?? null),
  });
}

describe("GET /health", () => {
  it("returns 200 with status ok and the app version", async () => {
    const app = buildTestApp();

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    const body = response.json<{ status: string; version: string }>();
    expect(body).toEqual({ status: "ok", version: packageJson.version });
    expect(body.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(response.cookies.length).toBe(0);

    await app.close();
  });
});

describe("POST /auth/login", () => {
  it("sets a session cookie and returns the public user on correct credentials", async () => {
    const passwordHash = await hashPassword("correct horse battery staple");
    const app = buildTestApp([
      { id: "u1", email: "a@example.com", passwordHash, role: "ADMIN" },
    ]);

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: {
        email: "a@example.com",
        password: "correct horse battery staple",
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: "u1",
      email: "a@example.com",
      role: "ADMIN",
    });
    expect(response.cookies.length).toBeGreaterThan(0);

    await app.close();
  });

  it.each([
    ["an unknown email", "nobody@example.com", "whatever"],
    ["a wrong password", "a@example.com", "wrong password"],
  ])(
    "returns 401 with a generic message for %s",
    async (_case, email, password) => {
      const passwordHash = await hashPassword("correct horse battery staple");
      const app = buildTestApp([
        { id: "u1", email: "a@example.com", passwordHash, role: "ADMIN" },
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/auth/login",
        payload: { email, password },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({ error: "invalid email or password" });
      expect(response.cookies.length).toBe(0);

      await app.close();
    },
  );

  it.each([
    ["missing password", { email: "a@example.com" }],
    ["missing email", { password: "x" }],
    ["empty body", {}],
  ])("returns 400 for %s", async (_case, payload) => {
    const app = buildTestApp();

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload,
    });

    expect(response.statusCode).toBe(400);

    await app.close();
  });
});

describe("GET /auth/me and POST /auth/logout", () => {
  it("returns 401 for /auth/me without a session", async () => {
    const app = buildTestApp();

    const response = await app.inject({ method: "GET", url: "/auth/me" });

    expect(response.statusCode).toBe(401);

    await app.close();
  });

  it("returns the current user after login, then 401 after logout", async () => {
    const passwordHash = await hashPassword("correct horse battery staple");
    const app = buildTestApp([
      { id: "u1", email: "a@example.com", passwordHash, role: "SALES" },
    ]);

    const loginResponse = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: {
        email: "a@example.com",
        password: "correct horse battery staple",
      },
    });
    const cookie = loginResponse.cookies[0];
    if (!cookie) throw new Error("expected a session cookie after login");

    const meResponse = await app.inject({
      method: "GET",
      url: "/auth/me",
      cookies: { [cookie.name]: cookie.value },
    });
    expect(meResponse.statusCode).toBe(200);
    expect(meResponse.json()).toEqual({
      id: "u1",
      email: "a@example.com",
      role: "SALES",
    });

    const logoutResponse = await app.inject({
      method: "POST",
      url: "/auth/logout",
      cookies: { [cookie.name]: cookie.value },
    });
    expect(logoutResponse.statusCode).toBe(200);

    const afterLogoutResponse = await app.inject({
      method: "GET",
      url: "/auth/me",
      cookies: { [cookie.name]: cookie.value },
    });
    expect(afterLogoutResponse.statusCode).toBe(401);

    await app.close();
  });
});

describe("requireRole", () => {
  async function loginAndGetCookie(
    app: ReturnType<typeof buildTestApp>,
    email: string,
    password: string,
  ) {
    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email, password },
    });
    const cookie = response.cookies[0];
    if (!cookie) throw new Error("expected a session cookie after login");
    return cookie;
  }

  it("responds 401 when there is no session", async () => {
    const app = buildTestApp();
    app.get(
      "/__test/admin-only",
      { preHandler: app.requireRole("ADMIN") },
      (_request, reply) => reply.send({ ok: true }),
    );

    const response = await app.inject({
      method: "GET",
      url: "/__test/admin-only",
    });

    expect(response.statusCode).toBe(401);

    await app.close();
  });

  it("responds 403 when the role does not match", async () => {
    const passwordHash = await hashPassword("x");
    const app = buildTestApp([
      { id: "u1", email: "sales@example.com", passwordHash, role: "SALES" },
    ]);
    app.get(
      "/__test/admin-only",
      { preHandler: app.requireRole("ADMIN") },
      (_request, reply) => reply.send({ ok: true }),
    );

    const cookie = await loginAndGetCookie(app, "sales@example.com", "x");
    const response = await app.inject({
      method: "GET",
      url: "/__test/admin-only",
      cookies: { [cookie.name]: cookie.value },
    });

    expect(response.statusCode).toBe(403);

    await app.close();
  });

  it("calls through when the role matches", async () => {
    const passwordHash = await hashPassword("x");
    const app = buildTestApp([
      { id: "u1", email: "admin@example.com", passwordHash, role: "ADMIN" },
    ]);
    app.get(
      "/__test/admin-only",
      { preHandler: app.requireRole("ADMIN") },
      (_request, reply) => reply.send({ ok: true }),
    );

    const cookie = await loginAndGetCookie(app, "admin@example.com", "x");
    const response = await app.inject({
      method: "GET",
      url: "/__test/admin-only",
      cookies: { [cookie.name]: cookie.value },
    });

    expect(response.statusCode).toBe(200);

    await app.close();
  });
});

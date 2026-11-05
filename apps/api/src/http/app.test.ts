import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import packageJson from "../../package.json" with { type: "json" };
import { hashPassword } from "../domain/password.js";
import type { CompanyRecord } from "../application/company.js";
import type { ContactRecord } from "../application/contact.js";
import type { UserRecord } from "../application/user.js";
import { buildApp } from "./app.js";

const SESSION_SECRET = "a".repeat(32);

function buildTestApp(
  users: UserRecord[] = [],
  companies: CompanyRecord[] = [],
  contacts: ContactRecord[] = [],
) {
  return buildApp({
    sessionSecret: SESSION_SECRET,
    findUserByEmail: (email) =>
      Promise.resolve(users.find((u) => u.email === email) ?? null),
    findUserById: (id) =>
      Promise.resolve(users.find((u) => u.id === id) ?? null),
    createCompany: (input) => {
      const company: CompanyRecord = {
        id: randomUUID(),
        name: input.name,
        website: input.website ?? null,
        notes: input.notes ?? null,
        ownerId: input.ownerId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      companies.push(company);
      return Promise.resolve(company);
    },
    findCompanyById: (id) =>
      Promise.resolve(companies.find((c) => c.id === id) ?? null),
    listAllCompanies: () => Promise.resolve(companies),
    listCompaniesByOwner: (ownerId) =>
      Promise.resolve(companies.filter((c) => c.ownerId === ownerId)),
    updateCompany: (id, patch) => {
      const company = companies.find((c) => c.id === id);
      if (!company) throw new Error(`no such company: ${id}`);
      Object.assign(company, patch, { updatedAt: new Date() });
      return Promise.resolve(company);
    },
    createContact: (input) => {
      const contact: ContactRecord = {
        id: randomUUID(),
        name: input.name,
        email: input.email ?? null,
        phone: input.phone ?? null,
        title: input.title ?? null,
        notes: input.notes ?? null,
        companyId: input.companyId,
        ownerId: input.ownerId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      contacts.push(contact);
      return Promise.resolve(contact);
    },
    findContactById: (id) =>
      Promise.resolve(contacts.find((c) => c.id === id) ?? null),
    listAllContacts: () => Promise.resolve(contacts),
    listContactsByOwner: (ownerId) =>
      Promise.resolve(contacts.filter((c) => c.ownerId === ownerId)),
    listContactsByCompany: (companyId) =>
      Promise.resolve(contacts.filter((c) => c.companyId === companyId)),
    listContactsByCompanyAndOwner: (companyId, ownerId) =>
      Promise.resolve(
        contacts.filter(
          (c) => c.companyId === companyId && c.ownerId === ownerId,
        ),
      ),
    updateContact: (id, patch) => {
      const contact = contacts.find((c) => c.id === id);
      if (!contact) throw new Error(`no such contact: ${id}`);
      Object.assign(contact, patch, { updatedAt: new Date() });
      return Promise.resolve(contact);
    },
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

describe("requireRole", () => {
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

describe("/companies", () => {
  const PASSWORD = "correct horse battery staple";

  async function buildUsersAndCookies(
    companies: CompanyRecord[] = [],
    contacts: ContactRecord[] = [],
  ) {
    const passwordHash = await hashPassword(PASSWORD);
    const users: UserRecord[] = [
      {
        id: "manager-1",
        email: "manager@example.com",
        passwordHash,
        role: "MANAGER",
      },
      {
        id: "sales-1",
        email: "sales1@example.com",
        passwordHash,
        role: "SALES",
      },
      {
        id: "sales-2",
        email: "sales2@example.com",
        passwordHash,
        role: "SALES",
      },
      {
        id: "admin-1",
        email: "admin@example.com",
        passwordHash,
        role: "ADMIN",
      },
    ];
    const app = buildTestApp(users, companies, contacts);
    const cookies = {
      manager: await loginAndGetCookie(app, "manager@example.com", PASSWORD),
      sales1: await loginAndGetCookie(app, "sales1@example.com", PASSWORD),
      sales2: await loginAndGetCookie(app, "sales2@example.com", PASSWORD),
      admin: await loginAndGetCookie(app, "admin@example.com", PASSWORD),
    };
    return { app, cookies };
  }

  describe("POST /companies", () => {
    it("creates a company owned by the current user", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/companies",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Acme", website: "https://acme.example" },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        name: "Acme",
        website: "https://acme.example",
        ownerId: "sales-1",
      });

      await app.close();
    });

    it("ignores an ownerId passed in the body", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/companies",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Acme", ownerId: "sales-2" },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        name: "Acme",
        ownerId: "sales-1",
      });

      await app.close();
    });

    it("returns 403 for an admin", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/companies",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: { name: "Acme" },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });

    it("returns 401 without a session", async () => {
      const { app } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/companies",
        payload: { name: "Acme" },
      });

      expect(response.statusCode).toBe(401);

      await app.close();
    });
  });

  describe("GET /companies", () => {
    it("returns every company for a manager", async () => {
      const companies: CompanyRecord[] = [
        {
          id: "c1",
          name: "Acme",
          website: null,
          notes: null,
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "c2",
          name: "Globex",
          website: null,
          notes: null,
          ownerId: "sales-2",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(companies);

      const response = await app.inject({
        method: "GET",
        url: "/companies",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<CompanyRecord[]>().map((c) => c.id)).toEqual([
        "c1",
        "c2",
      ]);

      await app.close();
    });

    it("returns only the current user's companies for a sales rep", async () => {
      const companies: CompanyRecord[] = [
        {
          id: "c1",
          name: "Acme",
          website: null,
          notes: null,
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "c2",
          name: "Globex",
          website: null,
          notes: null,
          ownerId: "sales-2",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(companies);

      const response = await app.inject({
        method: "GET",
        url: "/companies",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<CompanyRecord[]>().map((c) => c.id)).toEqual(["c1"]);

      await app.close();
    });
  });

  describe("GET /companies/:id", () => {
    it("returns 404 for a sales rep requesting another owner's company", async () => {
      const companies: CompanyRecord[] = [
        {
          id: "c1",
          name: "Acme",
          website: null,
          notes: null,
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(companies);

      const response = await app.inject({
        method: "GET",
        url: "/companies/c1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 for an unknown id", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "GET",
        url: "/companies/unknown",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns the company for its owner", async () => {
      const companies: CompanyRecord[] = [
        {
          id: "c1",
          name: "Acme",
          website: null,
          notes: null,
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(companies);

      const response = await app.inject({
        method: "GET",
        url: "/companies/c1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ id: "c1", name: "Acme" });

      await app.close();
    });
  });

  describe("PATCH /companies/:id", () => {
    it("updates the company when the sales rep owns it", async () => {
      const companies: CompanyRecord[] = [
        {
          id: "c1",
          name: "Acme",
          website: null,
          notes: null,
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(companies);

      const response = await app.inject({
        method: "PATCH",
        url: "/companies/c1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Acme Corp" },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ id: "c1", name: "Acme Corp" });

      await app.close();
    });

    it("returns 404 for a sales rep who does not own the company", async () => {
      const companies: CompanyRecord[] = [
        {
          id: "c1",
          name: "Acme",
          website: null,
          notes: null,
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(companies);

      const response = await app.inject({
        method: "PATCH",
        url: "/companies/c1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
        payload: { name: "Nope" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 400 for an empty body", async () => {
      const companies: CompanyRecord[] = [
        {
          id: "c1",
          name: "Acme",
          website: null,
          notes: null,
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(companies);

      const response = await app.inject({
        method: "PATCH",
        url: "/companies/c1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: {},
      });

      expect(response.statusCode).toBe(400);

      await app.close();
    });
  });
});

describe("/contacts", () => {
  const PASSWORD = "correct horse battery staple";

  async function buildUsersAndCookies(
    companies: CompanyRecord[] = [],
    contacts: ContactRecord[] = [],
  ) {
    const passwordHash = await hashPassword(PASSWORD);
    const users: UserRecord[] = [
      {
        id: "manager-1",
        email: "manager@example.com",
        passwordHash,
        role: "MANAGER",
      },
      {
        id: "sales-1",
        email: "sales1@example.com",
        passwordHash,
        role: "SALES",
      },
      {
        id: "sales-2",
        email: "sales2@example.com",
        passwordHash,
        role: "SALES",
      },
      {
        id: "admin-1",
        email: "admin@example.com",
        passwordHash,
        role: "ADMIN",
      },
    ];
    const app = buildTestApp(users, companies, contacts);
    const cookies = {
      manager: await loginAndGetCookie(app, "manager@example.com", PASSWORD),
      sales1: await loginAndGetCookie(app, "sales1@example.com", PASSWORD),
      sales2: await loginAndGetCookie(app, "sales2@example.com", PASSWORD),
      admin: await loginAndGetCookie(app, "admin@example.com", PASSWORD),
    };
    return { app, cookies };
  }

  const companyOwnedBySales1: CompanyRecord = {
    id: "c1",
    name: "Acme",
    website: null,
    notes: null,
    ownerId: "sales-1",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  describe("POST /contacts", () => {
    it("creates a contact owned by the current user when the company is visible to them", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        companyOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/contacts",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Jane", companyId: "c1", email: "jane@example.com" },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        name: "Jane",
        email: "jane@example.com",
        companyId: "c1",
        ownerId: "sales-1",
      });

      await app.close();
    });

    it("ignores an ownerId passed in the body", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        companyOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/contacts",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Jane", companyId: "c1", ownerId: "sales-2" },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        name: "Jane",
        ownerId: "sales-1",
      });

      await app.close();
    });

    it("returns 404 when the company does not exist", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/contacts",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Jane", companyId: "unknown" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 when a sales rep names a company they don't own", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        companyOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/contacts",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
        payload: { name: "Jane", companyId: "c1" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("allows a manager to attach a contact to any company", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        companyOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/contacts",
        cookies: { [cookies.manager.name]: cookies.manager.value },
        payload: { name: "Jane", companyId: "c1" },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        name: "Jane",
        ownerId: "manager-1",
      });

      await app.close();
    });

    it("returns 403 for an admin", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        companyOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/contacts",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: { name: "Jane", companyId: "c1" },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });

    it("returns 401 without a session", async () => {
      const { app } = await buildUsersAndCookies([companyOwnedBySales1]);

      const response = await app.inject({
        method: "POST",
        url: "/contacts",
        payload: { name: "Jane", companyId: "c1" },
      });

      expect(response.statusCode).toBe(401);

      await app.close();
    });
  });

  describe("GET /contacts", () => {
    const companyOwnedBySales2: CompanyRecord = {
      id: "c2",
      name: "Globex",
      website: null,
      notes: null,
      ownerId: "sales-2",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    function buildContacts(): ContactRecord[] {
      return [
        {
          id: "ct1",
          name: "Jane",
          email: null,
          phone: null,
          title: null,
          notes: null,
          companyId: "c1",
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "ct2",
          name: "Joe",
          email: null,
          phone: null,
          title: null,
          notes: null,
          companyId: "c2",
          ownerId: "sales-2",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
    }

    it("returns every contact for a manager with no filter", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1, companyOwnedBySales2],
        buildContacts(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/contacts",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<ContactRecord[]>().map((c) => c.id)).toEqual([
        "ct1",
        "ct2",
      ]);

      await app.close();
    });

    it("returns only the current user's contacts for a sales rep with no filter", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1, companyOwnedBySales2],
        buildContacts(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/contacts",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<ContactRecord[]>().map((c) => c.id)).toEqual([
        "ct1",
      ]);

      await app.close();
    });

    it("filters by companyId for a manager", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1, companyOwnedBySales2],
        buildContacts(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/contacts?companyId=c2",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<ContactRecord[]>().map((c) => c.id)).toEqual([
        "ct2",
      ]);

      await app.close();
    });

    it("filters by companyId for a sales rep, bounded by ownership", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1, companyOwnedBySales2],
        buildContacts(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/contacts?companyId=c2",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<ContactRecord[]>()).toEqual([]);

      await app.close();
    });
  });

  describe("GET /contacts/:id", () => {
    it("returns 404 for a sales rep requesting another owner's contact", async () => {
      const contacts: ContactRecord[] = [
        {
          id: "ct1",
          name: "Jane",
          email: null,
          phone: null,
          title: null,
          notes: null,
          companyId: "c1",
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        contacts,
      );

      const response = await app.inject({
        method: "GET",
        url: "/contacts/ct1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 for an unknown id", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        companyOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "GET",
        url: "/contacts/unknown",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns the contact for its owner", async () => {
      const contacts: ContactRecord[] = [
        {
          id: "ct1",
          name: "Jane",
          email: null,
          phone: null,
          title: null,
          notes: null,
          companyId: "c1",
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        contacts,
      );

      const response = await app.inject({
        method: "GET",
        url: "/contacts/ct1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ id: "ct1", name: "Jane" });

      await app.close();
    });
  });

  describe("PATCH /contacts/:id", () => {
    it("updates the contact when the sales rep owns it", async () => {
      const contacts: ContactRecord[] = [
        {
          id: "ct1",
          name: "Jane",
          email: null,
          phone: null,
          title: null,
          notes: null,
          companyId: "c1",
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        contacts,
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/contacts/ct1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Jane Doe" },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ id: "ct1", name: "Jane Doe" });

      await app.close();
    });

    it("returns 404 for a sales rep who does not own the contact", async () => {
      const contacts: ContactRecord[] = [
        {
          id: "ct1",
          name: "Jane",
          email: null,
          phone: null,
          title: null,
          notes: null,
          companyId: "c1",
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        contacts,
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/contacts/ct1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
        payload: { name: "Nope" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 400 for an empty body", async () => {
      const contacts: ContactRecord[] = [
        {
          id: "ct1",
          name: "Jane",
          email: null,
          phone: null,
          title: null,
          notes: null,
          companyId: "c1",
          ownerId: "sales-1",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        contacts,
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/contacts/ct1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: {},
      });

      expect(response.statusCode).toBe(400);

      await app.close();
    });
  });
});

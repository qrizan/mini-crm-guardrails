import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import packageJson from "../../package.json" with { type: "json" };
import { hashPassword } from "../domain/password.js";
import type { AuditLogEntryRecord } from "../application/auditLogEntry.js";
import type { CompanyRecord } from "../application/company.js";
import type { ContactRecord } from "../application/contact.js";
import type { DealRecord } from "../application/deal.js";
import type { UserRecord } from "../application/user.js";
import { buildApp } from "./app.js";

const SESSION_SECRET = "a".repeat(32);

function buildTestApp(
  users: UserRecord[] = [],
  companies: CompanyRecord[] = [],
  contacts: ContactRecord[] = [],
  deals: DealRecord[] = [],
  auditLog: AuditLogEntryRecord[] = [],
) {
  return buildApp({
    sessionSecret: SESSION_SECRET,
    findUserByEmail: (email) =>
      Promise.resolve(users.find((u) => u.email === email) ?? null),
    findUserById: (id) =>
      Promise.resolve(users.find((u) => u.id === id) ?? null),
    createUser: (input) => {
      const user: UserRecord = {
        id: randomUUID(),
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
      };
      users.push(user);
      return Promise.resolve(user);
    },
    listAllUsers: () => Promise.resolve(users),
    updateUserRole: (id, role) => {
      const user = users.find((u) => u.id === id);
      if (!user) throw new Error(`no such user: ${id}`);
      user.role = role;
      return Promise.resolve(user);
    },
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
    deleteCompany: (id) => {
      const index = companies.findIndex((c) => c.id === id);
      if (index !== -1) companies.splice(index, 1);
      return Promise.resolve();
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
    deleteContact: (id) => {
      const index = contacts.findIndex((c) => c.id === id);
      if (index !== -1) contacts.splice(index, 1);
      return Promise.resolve();
    },
    hasActiveContactsForCompany: (companyId) =>
      Promise.resolve(contacts.some((c) => c.companyId === companyId)),
    createDeal: (input) => {
      const deal: DealRecord = {
        id: randomUUID(),
        title: input.title,
        value: input.value,
        stage: input.stage ?? "OPEN",
        contactId: input.contactId,
        ownerId: input.ownerId,
        notes: input.notes ?? null,
        closedAt: input.closedAt ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      deals.push(deal);
      return Promise.resolve(deal);
    },
    findDealById: (id) =>
      Promise.resolve(deals.find((d) => d.id === id) ?? null),
    listAllDeals: () => Promise.resolve(deals),
    listDealsByOwner: (ownerId) =>
      Promise.resolve(deals.filter((d) => d.ownerId === ownerId)),
    listDealsByContact: (contactId) =>
      Promise.resolve(deals.filter((d) => d.contactId === contactId)),
    listDealsByContactAndOwner: (contactId, ownerId) =>
      Promise.resolve(
        deals.filter((d) => d.contactId === contactId && d.ownerId === ownerId),
      ),
    updateDeal: (id, patch) => {
      const deal = deals.find((d) => d.id === id);
      if (!deal) throw new Error(`no such deal: ${id}`);
      Object.assign(deal, patch, { updatedAt: new Date() });
      return Promise.resolve(deal);
    },
    deleteDeal: (id) => {
      const index = deals.findIndex((d) => d.id === id);
      if (index !== -1) deals.splice(index, 1);
      return Promise.resolve();
    },
    hasActiveDealsForContact: (contactId) =>
      Promise.resolve(deals.some((d) => d.contactId === contactId)),
    createAuditLogEntry: (input) => {
      const entry: AuditLogEntryRecord = {
        id: randomUUID(),
        actorId: input.actorId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        createdAt: new Date(),
      };
      auditLog.push(entry);
      return Promise.resolve(entry);
    },
    listAuditLogEntries: (filter) =>
      Promise.resolve(
        auditLog
          .filter((e) =>
            filter.entityType ? e.entityType === filter.entityType : true,
          )
          .filter((e) =>
            filter.entityId ? e.entityId === filter.entityId : true,
          )
          .toReversed(),
      ),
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

  it("sets @fastify/helmet's default security headers", async () => {
    const app = buildTestApp();

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("SAMEORIGIN");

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

  it("returns 429 after 10 attempts in a minute, from the same IP", async () => {
    const app = buildTestApp();
    const payload = { email: "nobody@example.com", password: "whatever" };

    for (let i = 0; i < 10; i++) {
      const response = await app.inject({
        method: "POST",
        url: "/auth/login",
        payload,
      });
      expect(response.statusCode).toBe(401);
    }

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload,
    });

    expect(response.statusCode).toBe(429);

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

  describe("DELETE /companies/:id", () => {
    it("deletes the company when the sales rep owns it and it has no contacts", async () => {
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
        method: "DELETE",
        url: "/companies/c1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(204);

      const getResponse = await app.inject({
        method: "GET",
        url: "/companies/c1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });
      expect(getResponse.statusCode).toBe(404);

      await app.close();
    });

    it("returns 409 and does not delete when the company has an active contact", async () => {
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
      const { app, cookies } = await buildUsersAndCookies(companies, contacts);

      const response = await app.inject({
        method: "DELETE",
        url: "/companies/c1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(409);

      const getResponse = await app.inject({
        method: "GET",
        url: "/companies/c1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });
      expect(getResponse.statusCode).toBe(200);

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
        method: "DELETE",
        url: "/companies/c1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 for an unknown id", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "DELETE",
        url: "/companies/unknown",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });
  });
});

describe("/contacts", () => {
  const PASSWORD = "correct horse battery staple";

  async function buildUsersAndCookies(
    companies: CompanyRecord[] = [],
    contacts: ContactRecord[] = [],
    deals: DealRecord[] = [],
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
    const app = buildTestApp(users, companies, contacts, deals);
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

  describe("DELETE /contacts/:id", () => {
    const contactOwnedBySales1: ContactRecord = {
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
    };

    it("deletes the contact when the sales rep owns it and it has no deals", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        [contactOwnedBySales1],
      );

      const response = await app.inject({
        method: "DELETE",
        url: "/contacts/ct1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(204);

      const getResponse = await app.inject({
        method: "GET",
        url: "/contacts/ct1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });
      expect(getResponse.statusCode).toBe(404);

      await app.close();
    });

    it("returns 409 and does not delete when the contact has an active deal", async () => {
      const deals: DealRecord[] = [
        {
          id: "d1",
          title: "Big Deal",
          value: 100,
          stage: "OPEN",
          contactId: "ct1",
          ownerId: "sales-1",
          notes: null,
          closedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        [contactOwnedBySales1],
        deals,
      );

      const response = await app.inject({
        method: "DELETE",
        url: "/contacts/ct1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(409);

      const getResponse = await app.inject({
        method: "GET",
        url: "/contacts/ct1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });
      expect(getResponse.statusCode).toBe(200);

      await app.close();
    });

    it("returns 404 for a sales rep who does not own the contact", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [companyOwnedBySales1],
        [contactOwnedBySales1],
      );

      const response = await app.inject({
        method: "DELETE",
        url: "/contacts/ct1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 for an unknown id", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "DELETE",
        url: "/contacts/unknown",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });
  });
});

describe("/deals", () => {
  const PASSWORD = "correct horse battery staple";

  async function buildUsersAndCookies(
    contacts: ContactRecord[] = [],
    deals: DealRecord[] = [],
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
    const app = buildTestApp(users, [], contacts, deals);
    const cookies = {
      manager: await loginAndGetCookie(app, "manager@example.com", PASSWORD),
      sales1: await loginAndGetCookie(app, "sales1@example.com", PASSWORD),
      sales2: await loginAndGetCookie(app, "sales2@example.com", PASSWORD),
      admin: await loginAndGetCookie(app, "admin@example.com", PASSWORD),
    };
    return { app, cookies };
  }

  const contactOwnedBySales1: ContactRecord = {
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
  };

  describe("POST /deals", () => {
    it("creates a deal owned by the current user when the contact is visible to them", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        contactOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { title: "Big Deal", value: 1000, contactId: "ct1" },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        title: "Big Deal",
        value: 1000,
        stage: "OPEN",
        closedAt: null,
        contactId: "ct1",
        ownerId: "sales-1",
      });

      await app.close();
    });

    it("ignores an ownerId passed in the body", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        contactOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: {
          title: "Big Deal",
          value: 1000,
          contactId: "ct1",
          ownerId: "sales-2",
        },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        title: "Big Deal",
        ownerId: "sales-1",
      });

      await app.close();
    });

    it("returns 404 when the contact does not exist", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { title: "Big Deal", value: 1000, contactId: "unknown" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 when a sales rep names a contact they don't own", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        contactOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
        payload: { title: "Big Deal", value: 1000, contactId: "ct1" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("allows a manager to attach a deal to any contact", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        contactOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        cookies: { [cookies.manager.name]: cookies.manager.value },
        payload: { title: "Big Deal", value: 1000, contactId: "ct1" },
      });

      expect(response.statusCode).toBe(201);
      expect(response.json()).toMatchObject({
        title: "Big Deal",
        ownerId: "manager-1",
      });

      await app.close();
    });

    it("sets closedAt immediately when created directly as WON", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        contactOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: {
          title: "Big Deal",
          value: 1000,
          contactId: "ct1",
          stage: "WON",
        },
      });

      expect(response.statusCode).toBe(201);
      const body = response.json<DealRecord>();
      expect(body.stage).toBe("WON");
      expect(body.closedAt).not.toBeNull();

      await app.close();
    });

    it("returns 403 for an admin", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        contactOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: { title: "Big Deal", value: 1000, contactId: "ct1" },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });

    it("returns 401 without a session", async () => {
      const { app } = await buildUsersAndCookies([contactOwnedBySales1]);

      const response = await app.inject({
        method: "POST",
        url: "/deals",
        payload: { title: "Big Deal", value: 1000, contactId: "ct1" },
      });

      expect(response.statusCode).toBe(401);

      await app.close();
    });
  });

  describe("GET /deals", () => {
    const contactOwnedBySales2: ContactRecord = {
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
    };

    function buildDeals(): DealRecord[] {
      return [
        {
          id: "d1",
          title: "Deal One",
          value: 100,
          stage: "OPEN",
          contactId: "ct1",
          ownerId: "sales-1",
          notes: null,
          closedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "d2",
          title: "Deal Two",
          value: 200,
          stage: "OPEN",
          contactId: "ct2",
          ownerId: "sales-2",
          notes: null,
          closedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
    }

    it("returns every deal for a manager with no filter", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1, contactOwnedBySales2],
        buildDeals(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/deals",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<DealRecord[]>().map((d) => d.id)).toEqual([
        "d1",
        "d2",
      ]);

      await app.close();
    });

    it("returns only the current user's deals for a sales rep with no filter", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1, contactOwnedBySales2],
        buildDeals(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/deals",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<DealRecord[]>().map((d) => d.id)).toEqual(["d1"]);

      await app.close();
    });

    it("filters by contactId for a manager", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1, contactOwnedBySales2],
        buildDeals(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/deals?contactId=ct2",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<DealRecord[]>().map((d) => d.id)).toEqual(["d2"]);

      await app.close();
    });

    it("filters by contactId for a sales rep, bounded by ownership", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1, contactOwnedBySales2],
        buildDeals(),
      );

      const response = await app.inject({
        method: "GET",
        url: "/deals?contactId=ct2",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<DealRecord[]>()).toEqual([]);

      await app.close();
    });
  });

  describe("GET /deals/:id", () => {
    const deal: DealRecord = {
      id: "d1",
      title: "Deal One",
      value: 100,
      stage: "OPEN",
      contactId: "ct1",
      ownerId: "sales-1",
      notes: null,
      closedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it("returns 404 for a sales rep requesting another owner's deal", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [deal],
      );

      const response = await app.inject({
        method: "GET",
        url: "/deals/d1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 for an unknown id", async () => {
      const { app, cookies } = await buildUsersAndCookies([
        contactOwnedBySales1,
      ]);

      const response = await app.inject({
        method: "GET",
        url: "/deals/unknown",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns the deal for its owner", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [deal],
      );

      const response = await app.inject({
        method: "GET",
        url: "/deals/d1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ id: "d1", title: "Deal One" });

      await app.close();
    });
  });

  describe("PATCH /deals/:id", () => {
    function buildOpenDeal(): DealRecord {
      return {
        id: "d1",
        title: "Deal One",
        value: 100,
        stage: "OPEN",
        contactId: "ct1",
        ownerId: "sales-1",
        notes: null,
        closedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    it("updates the deal when the sales rep owns it", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [buildOpenDeal()],
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/deals/d1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { title: "Bigger Deal" },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        id: "d1",
        title: "Bigger Deal",
      });

      await app.close();
    });

    it("returns 404 for a sales rep who does not own the deal", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [buildOpenDeal()],
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/deals/d1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
        payload: { title: "Nope" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 400 for an empty body", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [buildOpenDeal()],
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/deals/d1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: {},
      });

      expect(response.statusCode).toBe(400);

      await app.close();
    });

    it("sets closedAt when the stage moves from OPEN to WON", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [buildOpenDeal()],
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/deals/d1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { stage: "WON" },
      });

      expect(response.statusCode).toBe(200);
      const body = response.json<DealRecord>();
      expect(body.stage).toBe("WON");
      expect(body.closedAt).not.toBeNull();

      await app.close();
    });

    it("clears closedAt when the stage moves back to OPEN", async () => {
      const closedDeal = {
        ...buildOpenDeal(),
        stage: "WON" as const,
        closedAt: new Date(),
      };
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [closedDeal],
      );

      const response = await app.inject({
        method: "PATCH",
        url: "/deals/d1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { stage: "OPEN" },
      });

      expect(response.statusCode).toBe(200);
      const body = response.json<DealRecord>();
      expect(body.stage).toBe("OPEN");
      expect(body.closedAt).toBeNull();

      await app.close();
    });
  });

  describe("DELETE /deals/:id", () => {
    function buildOpenDeal(): DealRecord {
      return {
        id: "d1",
        title: "Deal One",
        value: 100,
        stage: "OPEN",
        contactId: "ct1",
        ownerId: "sales-1",
        notes: null,
        closedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }

    it("deletes the deal when the sales rep owns it", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [buildOpenDeal()],
      );

      const response = await app.inject({
        method: "DELETE",
        url: "/deals/d1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(204);

      const getResponse = await app.inject({
        method: "GET",
        url: "/deals/d1",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });
      expect(getResponse.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 for a sales rep who does not own the deal", async () => {
      const { app, cookies } = await buildUsersAndCookies(
        [contactOwnedBySales1],
        [buildOpenDeal()],
      );

      const response = await app.inject({
        method: "DELETE",
        url: "/deals/d1",
        cookies: { [cookies.sales2.name]: cookies.sales2.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 404 for an unknown id", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "DELETE",
        url: "/deals/unknown",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });
  });
});

describe("/audit-log", () => {
  const PASSWORD = "correct horse battery staple";

  async function buildUsersAndCookies() {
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
        id: "admin-1",
        email: "admin@example.com",
        passwordHash,
        role: "ADMIN",
      },
    ];
    const app = buildTestApp(users);
    const cookies = {
      manager: await loginAndGetCookie(app, "manager@example.com", PASSWORD),
      sales1: await loginAndGetCookie(app, "sales1@example.com", PASSWORD),
      admin: await loginAndGetCookie(app, "admin@example.com", PASSWORD),
    };
    return { app, cookies };
  }

  describe("GET /audit-log", () => {
    it("records an entry when a company is created, visible to an admin", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      await app.inject({
        method: "POST",
        url: "/companies",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Acme" },
      });

      const response = await app.inject({
        method: "GET",
        url: "/audit-log",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      expect(response.statusCode).toBe(200);
      const entries = response.json<AuditLogEntryRecord[]>();
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        actorId: "sales-1",
        action: "CREATE",
        entityType: "COMPANY",
      });

      await app.close();
    });

    it("records a second entry when that company is then updated", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const created = await app.inject({
        method: "POST",
        url: "/companies",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Acme" },
      });
      const companyId = created.json<CompanyRecord>().id;

      await app.inject({
        method: "PATCH",
        url: `/companies/${companyId}`,
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Acme Corp" },
      });

      const response = await app.inject({
        method: "GET",
        url: "/audit-log",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      const entries = response.json<AuditLogEntryRecord[]>();
      expect(entries.map((e) => e.action)).toEqual(["UPDATE", "CREATE"]);
      expect(entries.every((e) => e.entityId === companyId)).toBe(true);

      await app.close();
    });

    it("filters by entityType", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const company = await app.inject({
        method: "POST",
        url: "/companies",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Acme" },
      });
      const companyId = company.json<CompanyRecord>().id;
      await app.inject({
        method: "POST",
        url: "/contacts",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: { name: "Jane", companyId },
      });

      const response = await app.inject({
        method: "GET",
        url: "/audit-log?entityType=CONTACT",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      const entries = response.json<AuditLogEntryRecord[]>();
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({ entityType: "CONTACT" });

      await app.close();
    });

    it("returns 403 for a manager", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "GET",
        url: "/audit-log",
        cookies: { [cookies.manager.name]: cookies.manager.value },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });

    it("returns 403 for a sales rep", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "GET",
        url: "/audit-log",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });

    it("returns 401 without a session", async () => {
      const { app } = await buildUsersAndCookies();

      const response = await app.inject({ method: "GET", url: "/audit-log" });

      expect(response.statusCode).toBe(401);

      await app.close();
    });
  });
});

describe("/users", () => {
  const PASSWORD = "correct horse battery staple";

  async function buildUsersAndCookies() {
    const passwordHash = await hashPassword(PASSWORD);
    const users: UserRecord[] = [
      {
        id: "admin-1",
        email: "admin@example.com",
        passwordHash,
        role: "ADMIN",
      },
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
    ];
    const app = buildTestApp(users);
    const cookies = {
      admin: await loginAndGetCookie(app, "admin@example.com", PASSWORD),
      manager: await loginAndGetCookie(app, "manager@example.com", PASSWORD),
      sales1: await loginAndGetCookie(app, "sales1@example.com", PASSWORD),
    };
    return { app, cookies, users };
  }

  describe("POST /users", () => {
    it("creates a user and returns its public shape", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/users",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: {
          email: "newsales@example.com",
          password: "whatever123",
          role: "SALES",
        },
      });

      expect(response.statusCode).toBe(201);
      const body = response.json<UserRecord>();
      expect(body).toMatchObject({
        email: "newsales@example.com",
        role: "SALES",
      });
      expect(body).not.toHaveProperty("passwordHash");

      await app.close();
    });

    it("records an audit log entry for the created user", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const created = await app.inject({
        method: "POST",
        url: "/users",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: {
          email: "newsales@example.com",
          password: "whatever123",
          role: "SALES",
        },
      });
      const userId = created.json<UserRecord>().id;

      const response = await app.inject({
        method: "GET",
        url: "/audit-log?entityType=USER",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      const entries = response.json<AuditLogEntryRecord[]>();
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        actorId: "admin-1",
        action: "CREATE",
        entityType: "USER",
        entityId: userId,
      });

      await app.close();
    });

    it("returns 409 when the email is already taken", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/users",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: {
          email: "sales1@example.com",
          password: "whatever123",
          role: "SALES",
        },
      });

      expect(response.statusCode).toBe(409);

      await app.close();
    });

    it("returns 403 for a manager", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/users",
        cookies: { [cookies.manager.name]: cookies.manager.value },
        payload: {
          email: "newsales@example.com",
          password: "whatever123",
          role: "SALES",
        },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });

    it("returns 403 for a sales rep", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/users",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
        payload: {
          email: "newsales@example.com",
          password: "whatever123",
          role: "SALES",
        },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });

    it("returns 401 without a session", async () => {
      const { app } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "POST",
        url: "/users",
        payload: {
          email: "newsales@example.com",
          password: "whatever123",
          role: "SALES",
        },
      });

      expect(response.statusCode).toBe(401);

      await app.close();
    });
  });

  describe("GET /users", () => {
    it("lists every user in its public shape", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "GET",
        url: "/users",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      expect(response.statusCode).toBe(200);
      const body = response.json<UserRecord[]>();
      expect(body).toHaveLength(3);
      expect(body.every((u) => !("passwordHash" in u))).toBe(true);

      await app.close();
    });

    it("returns 403 for a sales rep", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "GET",
        url: "/users",
        cookies: { [cookies.sales1.name]: cookies.sales1.value },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });
  });

  describe("GET /users/:id", () => {
    it("returns the user's public shape", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "GET",
        url: "/users/sales-1",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<UserRecord>()).toMatchObject({
        id: "sales-1",
        email: "sales1@example.com",
        role: "SALES",
      });

      await app.close();
    });

    it("returns 404 when the user does not exist", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "GET",
        url: "/users/unknown",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });
  });

  describe("PATCH /users/:id", () => {
    it("updates the role and returns the updated public shape", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "PATCH",
        url: "/users/sales-1",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: { role: "MANAGER" },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<UserRecord>()).toMatchObject({
        id: "sales-1",
        role: "MANAGER",
      });

      await app.close();
    });

    it("records an audit log entry when the role changes", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      await app.inject({
        method: "PATCH",
        url: "/users/sales-1",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: { role: "MANAGER" },
      });

      const response = await app.inject({
        method: "GET",
        url: "/audit-log?entityType=USER",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });

      const entries = response.json<AuditLogEntryRecord[]>();
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        actorId: "admin-1",
        action: "UPDATE",
        entityType: "USER",
        entityId: "sales-1",
      });

      await app.close();
    });

    it("returns 400 and does not log when the admin targets their own id", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "PATCH",
        url: "/users/admin-1",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: { role: "SALES" },
      });

      expect(response.statusCode).toBe(400);

      const auditResponse = await app.inject({
        method: "GET",
        url: "/audit-log?entityType=USER",
        cookies: { [cookies.admin.name]: cookies.admin.value },
      });
      expect(auditResponse.json<AuditLogEntryRecord[]>()).toHaveLength(0);

      await app.close();
    });

    it("returns 404 when the target user does not exist", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "PATCH",
        url: "/users/unknown",
        cookies: { [cookies.admin.name]: cookies.admin.value },
        payload: { role: "MANAGER" },
      });

      expect(response.statusCode).toBe(404);

      await app.close();
    });

    it("returns 403 for a manager", async () => {
      const { app, cookies } = await buildUsersAndCookies();

      const response = await app.inject({
        method: "PATCH",
        url: "/users/sales-1",
        cookies: { [cookies.manager.name]: cookies.manager.value },
        payload: { role: "ADMIN" },
      });

      expect(response.statusCode).toBe(403);

      await app.close();
    });
  });
});

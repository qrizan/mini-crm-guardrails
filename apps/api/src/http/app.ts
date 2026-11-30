import fastifyCookie from "@fastify/cookie";
import fastifyHelmet from "@fastify/helmet";
import fastifyRateLimit from "@fastify/rate-limit";
import fastifySession from "@fastify/session";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import packageJson from "../../package.json" with { type: "json" };
import { authenticate } from "../application/authenticate.ts";
import type {
  AuditEntityType,
  CreateAuditLogEntry,
  ListAuditLogEntries,
} from "../application/auditLogEntry.js";
import {
  createCompanyForUser,
  deleteCompanyForUser,
  getCompanyForUser,
  listCompaniesForUser,
  updateCompanyForUser,
} from "../application/companies.ts";
import type {
  CreateCompany,
  DeleteCompany,
  FindCompanyById,
  ListAllCompanies,
  ListCompaniesByOwner,
  UpdateCompany,
} from "../application/company.js";
import {
  createContactForUser,
  deleteContactForUser,
  getContactForUser,
  listContactsForUser,
  updateContactForUser,
} from "../application/contacts.ts";
import type {
  CreateContact,
  DeleteContact,
  FindContactById,
  HasActiveContactsForCompany,
  ListAllContacts,
  ListContactsByCompany,
  ListContactsByCompanyAndOwner,
  ListContactsByOwner,
  UpdateContact,
} from "../application/contact.js";
import { resolveCurrentUser } from "../application/currentUser.ts";
import {
  createDealForUser,
  deleteDealForUser,
  getDealForUser,
  listDealsForUser,
  updateDealForUser,
} from "../application/deals.ts";
import type {
  CreateDeal,
  DealStage,
  DeleteDeal,
  FindDealById,
  HasActiveDealsForContact,
  ListAllDeals,
  ListDealsByContact,
  ListDealsByContactAndOwner,
  ListDealsByOwner,
  UpdateDeal,
} from "../application/deal.js";
import type {
  CreateUser,
  FindUserByEmail,
  FindUserById,
  ListAllUsers,
  PublicUser,
  UpdateUserRole,
} from "../application/user.js";
import {
  createUserByAdmin,
  getUser,
  listUsers,
  updateUserRoleByAdmin,
} from "../application/users.ts";

declare module "fastify" {
  interface FastifyRequest {
    currentUser?: PublicUser;
  }
  interface FastifyInstance {
    requireRole: (
      ...roles: PublicUser["role"][]
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface Session {
    userId?: string;
  }
}

export interface BuildAppOptions {
  sessionSecret: string;
  findUserByEmail: FindUserByEmail;
  findUserById: FindUserById;
  createUser: CreateUser;
  listAllUsers: ListAllUsers;
  updateUserRole: UpdateUserRole;
  createCompany: CreateCompany;
  findCompanyById: FindCompanyById;
  listAllCompanies: ListAllCompanies;
  listCompaniesByOwner: ListCompaniesByOwner;
  updateCompany: UpdateCompany;
  deleteCompany: DeleteCompany;
  createContact: CreateContact;
  findContactById: FindContactById;
  listAllContacts: ListAllContacts;
  listContactsByOwner: ListContactsByOwner;
  listContactsByCompany: ListContactsByCompany;
  listContactsByCompanyAndOwner: ListContactsByCompanyAndOwner;
  updateContact: UpdateContact;
  deleteContact: DeleteContact;
  hasActiveContactsForCompany: HasActiveContactsForCompany;
  createDeal: CreateDeal;
  findDealById: FindDealById;
  listAllDeals: ListAllDeals;
  listDealsByOwner: ListDealsByOwner;
  listDealsByContact: ListDealsByContact;
  listDealsByContactAndOwner: ListDealsByContactAndOwner;
  updateDeal: UpdateDeal;
  deleteDeal: DeleteDeal;
  hasActiveDealsForContact: HasActiveDealsForContact;
  createAuditLogEntry: CreateAuditLogEntry;
  listAuditLogEntries: ListAuditLogEntries;
  /**
   * Whether the session cookie carries the Secure attribute. Defaults to
   * false: no production target is decided yet (ADR-0004), and the local
   * dev server runs over plain HTTP. Flip this on wherever the app is
   * actually served over HTTPS.
   */
  secureCookie?: boolean;
}

const loginBodySchema = {
  type: "object",
  required: ["email", "password"],
  additionalProperties: false,
  properties: {
    email: { type: "string", minLength: 1 },
    password: { type: "string", minLength: 1 },
  },
} as const;

const createCompanyBodySchema = {
  type: "object",
  required: ["name"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1 },
    website: { type: "string" },
    notes: { type: "string" },
  },
} as const;

const updateCompanyBodySchema = {
  type: "object",
  minProperties: 1,
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1 },
    website: { type: "string" },
    notes: { type: "string" },
  },
} as const;

const createContactBodySchema = {
  type: "object",
  required: ["name", "companyId"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1 },
    companyId: { type: "string", minLength: 1 },
    email: { type: "string" },
    phone: { type: "string" },
    title: { type: "string" },
    notes: { type: "string" },
  },
} as const;

const updateContactBodySchema = {
  type: "object",
  minProperties: 1,
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1 },
    email: { type: "string" },
    phone: { type: "string" },
    title: { type: "string" },
    notes: { type: "string" },
  },
} as const;

const listContactsQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    companyId: { type: "string", minLength: 1 },
  },
} as const;

const dealStageEnum = ["OPEN", "WON", "LOST"] as const;

const createDealBodySchema = {
  type: "object",
  required: ["title", "value", "contactId"],
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1 },
    value: { type: "number" },
    contactId: { type: "string", minLength: 1 },
    stage: { type: "string", enum: dealStageEnum },
    notes: { type: "string" },
  },
} as const;

const updateDealBodySchema = {
  type: "object",
  minProperties: 1,
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1 },
    value: { type: "number" },
    stage: { type: "string", enum: dealStageEnum },
    notes: { type: "string" },
  },
} as const;

const listDealsQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    contactId: { type: "string", minLength: 1 },
  },
} as const;

const roleEnum = ["ADMIN", "MANAGER", "SALES"] as const;

const createUserBodySchema = {
  type: "object",
  required: ["email", "password", "role"],
  additionalProperties: false,
  properties: {
    email: { type: "string", minLength: 1 },
    password: { type: "string", minLength: 1 },
    role: { type: "string", enum: roleEnum },
  },
} as const;

const updateUserRoleBodySchema = {
  type: "object",
  required: ["role"],
  additionalProperties: false,
  properties: {
    role: { type: "string", enum: roleEnum },
  },
} as const;

const auditEntityTypeEnum = ["COMPANY", "CONTACT", "DEAL", "USER"] as const;

const listAuditLogQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    entityType: { type: "string", enum: auditEntityTypeEnum },
    entityId: { type: "string", minLength: 1 },
  },
} as const;

export function buildApp(options: BuildAppOptions) {
  const app = Fastify();

  app.register(fastifyHelmet);
  // global: false so rate limiting only applies to routes that opt in via
  // their own `config.rateLimit` (just POST /auth/login, below).
  app.register(fastifyRateLimit, { global: false });

  app.register(fastifyCookie);
  app.register(fastifySession, {
    secret: options.sessionSecret,
    // Only set the cookie once a route actually writes to the session
    // (login). Without this, every request — including /health — gets
    // a fresh, unused session, which also means an unbounded number of
    // orphaned entries in @fastify/session's in-memory store.
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: options.secureCookie ?? false,
    },
  });

  app.decorate(
    "requireRole",
    (...roles: PublicUser["role"][]) =>
      async (request: FastifyRequest, reply: FastifyReply) => {
        if (!request.currentUser) {
          await reply.code(401).send({ error: "not signed in" });
          return;
        }
        if (!roles.includes(request.currentUser.role)) {
          await reply.code(403).send({ error: "forbidden" });
        }
      },
  );

  app.addHook("onRequest", async (request) => {
    const userId = request.session.userId;
    if (userId) {
      request.currentUser =
        (await resolveCurrentUser(options.findUserById, userId)) ?? undefined;
    }
  });

  app.get("/health", (_request, reply) =>
    reply.send({ status: "ok", version: packageJson.version }),
  );

  // @fastify/rate-limit wires itself into a route via an `onRoute` hook,
  // which runs synchronously at route-registration time (fastify/lib/route.js).
  // Since that plugin's own registration is deferred (avvio's boot queue),
  // defining this route in the same synchronous pass as `app.register`
  // above would compile it before the hook is attached. `app.after` defers
  // this route's registration until the rate-limit plugin has loaded.
  app.after(() => {
    app.post<{ Body: { email: string; password: string } }>(
      "/auth/login",
      {
        schema: { body: loginBodySchema },
        config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
      },
      async (request, reply) => {
        const { email, password } = request.body;
        const user = await authenticate(
          options.findUserByEmail,
          email,
          password,
        );

        if (!user) {
          return reply.code(401).send({ error: "invalid email or password" });
        }

        request.session.userId = user.id;
        return reply.send(user);
      },
    );
  });

  app.post("/auth/logout", async (request, reply) => {
    await request.session.destroy();
    return reply.send({ ok: true });
  });

  app.get("/auth/me", (request, reply) => {
    if (!request.currentUser) {
      return reply.code(401).send({ error: "not signed in" });
    }
    return reply.send(request.currentUser);
  });

  app.post<{ Body: { name: string; website?: string; notes?: string } }>(
    "/companies",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { body: createCompanyBodySchema },
    },
    async (request, reply) => {
      const company = await createCompanyForUser(
        options.createCompany,
        options.createAuditLogEntry,
        request.currentUser!,
        request.body,
      );
      return reply.code(201).send(company);
    },
  );

  app.get(
    "/companies",
    { preHandler: app.requireRole("MANAGER", "SALES") },
    async (request, reply) => {
      const companies = await listCompaniesForUser(
        options.listAllCompanies,
        options.listCompaniesByOwner,
        request.currentUser!,
      );
      return reply.send(companies);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/companies/:id",
    { preHandler: app.requireRole("MANAGER", "SALES") },
    async (request, reply) => {
      const company = await getCompanyForUser(
        options.findCompanyById,
        request.currentUser!,
        request.params.id,
      );
      if (!company) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.send(company);
    },
  );

  app.patch<{
    Params: { id: string };
    Body: { name?: string; website?: string; notes?: string };
  }>(
    "/companies/:id",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { body: updateCompanyBodySchema },
    },
    async (request, reply) => {
      const company = await updateCompanyForUser(
        options.findCompanyById,
        options.updateCompany,
        options.createAuditLogEntry,
        request.currentUser!,
        request.params.id,
        request.body,
      );
      if (!company) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.send(company);
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/companies/:id",
    { preHandler: app.requireRole("MANAGER", "SALES") },
    async (request, reply) => {
      const result = await deleteCompanyForUser(
        options.findCompanyById,
        options.hasActiveContactsForCompany,
        options.deleteCompany,
        options.createAuditLogEntry,
        request.currentUser!,
        request.params.id,
      );
      if (result.status === "not-found") {
        return reply.code(404).send({ error: "not found" });
      }
      if (result.status === "has-active-contacts") {
        return reply.code(409).send({ error: "company has active contacts" });
      }
      return reply.code(204).send();
    },
  );

  app.post<{
    Body: {
      name: string;
      companyId: string;
      email?: string;
      phone?: string;
      title?: string;
      notes?: string;
    };
  }>(
    "/contacts",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { body: createContactBodySchema },
    },
    async (request, reply) => {
      const contact = await createContactForUser(
        options.findCompanyById,
        options.createContact,
        options.createAuditLogEntry,
        request.currentUser!,
        request.body,
      );
      if (!contact) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.code(201).send(contact);
    },
  );

  app.get<{ Querystring: { companyId?: string } }>(
    "/contacts",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { querystring: listContactsQuerySchema },
    },
    async (request, reply) => {
      const contacts = await listContactsForUser(
        options.listAllContacts,
        options.listContactsByOwner,
        options.listContactsByCompany,
        options.listContactsByCompanyAndOwner,
        request.currentUser!,
        request.query.companyId,
      );
      return reply.send(contacts);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/contacts/:id",
    { preHandler: app.requireRole("MANAGER", "SALES") },
    async (request, reply) => {
      const contact = await getContactForUser(
        options.findContactById,
        request.currentUser!,
        request.params.id,
      );
      if (!contact) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.send(contact);
    },
  );

  app.patch<{
    Params: { id: string };
    Body: {
      name?: string;
      email?: string;
      phone?: string;
      title?: string;
      notes?: string;
    };
  }>(
    "/contacts/:id",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { body: updateContactBodySchema },
    },
    async (request, reply) => {
      const contact = await updateContactForUser(
        options.findContactById,
        options.updateContact,
        options.createAuditLogEntry,
        request.currentUser!,
        request.params.id,
        request.body,
      );
      if (!contact) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.send(contact);
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/contacts/:id",
    { preHandler: app.requireRole("MANAGER", "SALES") },
    async (request, reply) => {
      const result = await deleteContactForUser(
        options.findContactById,
        options.hasActiveDealsForContact,
        options.deleteContact,
        options.createAuditLogEntry,
        request.currentUser!,
        request.params.id,
      );
      if (result.status === "not-found") {
        return reply.code(404).send({ error: "not found" });
      }
      if (result.status === "has-active-deals") {
        return reply.code(409).send({ error: "contact has active deals" });
      }
      return reply.code(204).send();
    },
  );

  app.post<{
    Body: {
      title: string;
      value: number;
      contactId: string;
      stage?: DealStage;
      notes?: string;
    };
  }>(
    "/deals",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { body: createDealBodySchema },
    },
    async (request, reply) => {
      const deal = await createDealForUser(
        options.findContactById,
        options.createDeal,
        options.createAuditLogEntry,
        request.currentUser!,
        request.body,
      );
      if (!deal) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.code(201).send(deal);
    },
  );

  app.get<{ Querystring: { contactId?: string } }>(
    "/deals",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { querystring: listDealsQuerySchema },
    },
    async (request, reply) => {
      const deals = await listDealsForUser(
        options.listAllDeals,
        options.listDealsByOwner,
        options.listDealsByContact,
        options.listDealsByContactAndOwner,
        request.currentUser!,
        request.query.contactId,
      );
      return reply.send(deals);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/deals/:id",
    { preHandler: app.requireRole("MANAGER", "SALES") },
    async (request, reply) => {
      const deal = await getDealForUser(
        options.findDealById,
        request.currentUser!,
        request.params.id,
      );
      if (!deal) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.send(deal);
    },
  );

  app.patch<{
    Params: { id: string };
    Body: {
      title?: string;
      value?: number;
      stage?: DealStage;
      notes?: string;
    };
  }>(
    "/deals/:id",
    {
      preHandler: app.requireRole("MANAGER", "SALES"),
      schema: { body: updateDealBodySchema },
    },
    async (request, reply) => {
      const deal = await updateDealForUser(
        options.findDealById,
        options.updateDeal,
        options.createAuditLogEntry,
        request.currentUser!,
        request.params.id,
        request.body,
      );
      if (!deal) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.send(deal);
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/deals/:id",
    { preHandler: app.requireRole("MANAGER", "SALES") },
    async (request, reply) => {
      const result = await deleteDealForUser(
        options.findDealById,
        options.deleteDeal,
        options.createAuditLogEntry,
        request.currentUser!,
        request.params.id,
      );
      if (result.status === "not-found") {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.code(204).send();
    },
  );

  app.post<{
    Body: { email: string; password: string; role: PublicUser["role"] };
  }>(
    "/users",
    {
      preHandler: app.requireRole("ADMIN"),
      schema: { body: createUserBodySchema },
    },
    async (request, reply) => {
      const result = await createUserByAdmin(
        options.findUserByEmail,
        options.createUser,
        options.createAuditLogEntry,
        request.currentUser!,
        request.body,
      );
      if (result.status === "email-taken") {
        return reply.code(409).send({ error: "email already in use" });
      }
      return reply.code(201).send(result.user);
    },
  );

  app.get(
    "/users",
    { preHandler: app.requireRole("ADMIN") },
    async (_request, reply) => {
      const users = await listUsers(options.listAllUsers);
      return reply.send(users);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/users/:id",
    { preHandler: app.requireRole("ADMIN") },
    async (request, reply) => {
      const user = await getUser(options.findUserById, request.params.id);
      if (!user) {
        return reply.code(404).send({ error: "not found" });
      }
      return reply.send(user);
    },
  );

  app.patch<{
    Params: { id: string };
    Body: { role: PublicUser["role"] };
  }>(
    "/users/:id",
    {
      preHandler: app.requireRole("ADMIN"),
      schema: { body: updateUserRoleBodySchema },
    },
    async (request, reply) => {
      const result = await updateUserRoleByAdmin(
        options.findUserById,
        options.updateUserRole,
        options.createAuditLogEntry,
        request.currentUser!,
        request.params.id,
        request.body.role,
      );
      if (result.status === "not-found") {
        return reply.code(404).send({ error: "not found" });
      }
      if (result.status === "self") {
        return reply.code(400).send({ error: "cannot change your own role" });
      }
      return reply.send(result.user);
    },
  );

  app.get<{ Querystring: { entityType?: AuditEntityType; entityId?: string } }>(
    "/audit-log",
    {
      preHandler: app.requireRole("ADMIN"),
      schema: { querystring: listAuditLogQuerySchema },
    },
    async (request, reply) => {
      const entries = await options.listAuditLogEntries({
        entityType: request.query.entityType,
        entityId: request.query.entityId,
      });
      return reply.send(entries);
    },
  );

  return app;
}

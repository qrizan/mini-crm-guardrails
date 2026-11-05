import fastifyCookie from "@fastify/cookie";
import fastifySession from "@fastify/session";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import packageJson from "../../package.json" with { type: "json" };
import { authenticate } from "../application/authenticate.ts";
import {
  createCompanyForUser,
  getCompanyForUser,
  listCompaniesForUser,
  updateCompanyForUser,
} from "../application/companies.ts";
import type {
  CreateCompany,
  FindCompanyById,
  ListAllCompanies,
  ListCompaniesByOwner,
  UpdateCompany,
} from "../application/company.js";
import {
  createContactForUser,
  getContactForUser,
  listContactsForUser,
  updateContactForUser,
} from "../application/contacts.ts";
import type {
  CreateContact,
  FindContactById,
  ListAllContacts,
  ListContactsByCompany,
  ListContactsByCompanyAndOwner,
  ListContactsByOwner,
  UpdateContact,
} from "../application/contact.js";
import { resolveCurrentUser } from "../application/currentUser.ts";
import type {
  FindUserByEmail,
  FindUserById,
  PublicUser,
} from "../application/user.js";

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
  createCompany: CreateCompany;
  findCompanyById: FindCompanyById;
  listAllCompanies: ListAllCompanies;
  listCompaniesByOwner: ListCompaniesByOwner;
  updateCompany: UpdateCompany;
  createContact: CreateContact;
  findContactById: FindContactById;
  listAllContacts: ListAllContacts;
  listContactsByOwner: ListContactsByOwner;
  listContactsByCompany: ListContactsByCompany;
  listContactsByCompanyAndOwner: ListContactsByCompanyAndOwner;
  updateContact: UpdateContact;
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

export function buildApp(options: BuildAppOptions) {
  const app = Fastify();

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

  app.post<{ Body: { email: string; password: string } }>(
    "/auth/login",
    { schema: { body: loginBodySchema } },
    async (request, reply) => {
      const { email, password } = request.body;
      const user = await authenticate(options.findUserByEmail, email, password);

      if (!user) {
        return reply.code(401).send({ error: "invalid email or password" });
      }

      request.session.userId = user.id;
      return reply.send(user);
    },
  );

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

  return app;
}

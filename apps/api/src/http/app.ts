import fastifyCookie from "@fastify/cookie";
import fastifySession from "@fastify/session";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import packageJson from "../../package.json" with { type: "json" };
import { authenticate } from "../application/authenticate.ts";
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

  return app;
}

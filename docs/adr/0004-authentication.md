# ADR-0004: Authentication: password hashing and session mechanism

Status: Accepted

## Context

Every endpoint has to check authorization, including ownership of the record (see `CLAUDE.md`, Security). That needs a `User` with a role, and a way to resolve who is calling on every request. Neither exists yet: `schema.prisma` has no models, and nothing in `apps/api` authenticates a request. This blocks the first domain feature (companies), which needs an owner and role-based access.

The same selection criteria as ADR-0001 apply, in the same order: supported release, compatibility with the rest of the stack, wide use and maturity, and the fewest moving parts.

Versions were read from the npm registry on 2026-10-26.

## Options considered

| Category          | Chosen                                                           | Also considered                                                                    | Why not                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Password hashing  | `node:crypto`'s `scrypt`, built into Node.js                     | `bcrypt`, `argon2`                                                                 | Both are native addons that need a build script at install time. `pnpm-workspace.yaml` blocks install scripts for everything except `@prisma/engines`; adding either means widening that allowlist for a password-hashing library. `scrypt` is a password-hashing KDF already in Node's standard library, so it adds no dependency and no build step.                                                                                                                           |
| Session mechanism | `@fastify/session` + `@fastify/cookie`, a signed httpOnly cookie | `jsonwebtoken` (JWT bearer token), a hand-rolled signed cookie using `node:crypto` | Both `@fastify/*` packages are maintained by the Fastify team, pure JavaScript, and widely used. A signed httpOnly cookie keeps the session token out of reach of page JavaScript; a JWT is typically kept in `localStorage` by the SPA calling it, which `document.cookie` cannot reach but any injected script can. Hand-rolling the signing and verification is exactly the already-solved, security-sensitive problem ADR-0001's "mature, widely used" criterion rules out. |
| API/SPA origin    | Same origin in development, via a Vite dev-server proxy (`/api`) | Separate origins with explicit CORS (`@fastify/cors`)                              | A signed cookie needs `credentials: "include"` on every `fetch` plus matching `Access-Control-Allow-Origin`/`-Credentials` response headers to cross an origin at all; getting that pair wrong silently drops the cookie with no error. Same origin sidesteps it entirely and adds no dependency, against one more plugin for CORS. How this is served in production is not decided yet; revisit when a deployment target exists.                                               |

`@fastify/session@11.1.5` and `@fastify/cookie@11.1.3` are both pure JavaScript (no native binding, no install script) and declare no peer dependency on a specific Fastify major version.

## Decision

Add `@fastify/session` and `@fastify/cookie` as dependencies of `apps/api`. Hash passwords with `scrypt` from `node:crypto`; no new dependency for that.

Session state is a signed httpOnly cookie, not a server-side session store: the cookie itself carries the signed user id, so there is no session table and nothing to clean up when a session expires. `@fastify/session`'s default in-memory store is unsuitable for anything beyond this (it does not survive a restart or run across multiple instances), but this project runs one API instance for now; moving to a shared store is a new ADR if that changes.

The cookie is signed with `SESSION_SECRET`, a new required environment variable, validated in `config.ts` the same way `DATABASE_URL` is: no default, the process refuses to start without it. It is a local credential like the rest of `.env`: a placeholder in `.env.example`, generated for real locally, never committed, never logged.

The session cookie carries no `maxAge`: it is a browser-session cookie that ends when the browser closes, not a fixed expiry window. "Stay signed in" across browser restarts is a new decision, not implied by this one.

`@fastify/session` is registered with `saveUninitialized: false`. Its default (`true`) sets a session, and so a cookie, on every request — including `/health` and a failed login — whether or not the route ever writes to the session. Confirmed 2026-10-27 against the running `pnpm dev` server: every response carried a `Set-Cookie` header before this was set, none did for `/health` after. With the default, the in-memory store also grows by one unused entry per unauthenticated request, with no eviction.

`apps/web`'s Vite dev server proxies `/api` to the API (`server.proxy` in `vite.config.ts`), so the browser only ever talks to one origin in development and the cookie is always first-party. No CORS configuration is added.

The authorization building block (reading the session, attaching the current user and role to the request, and the `requireRole`/ownership checks routes call) is specified in `docs/specs/0001-auth.md`, not here. This ADR covers the mechanism; the spec covers the behavior.

## Consequences

- Password hashing and session-cookie verification are pure functions with no I/O; they belong in `domain` or `application`, not `http`, under the layering rule from ADR-0001. Looking up a `User` by email through Prisma is an `infrastructure`/`application` concern, same as the existing Prisma client factory.
- `@fastify/session`'s default in-memory store means every session is lost on an API restart or redeploy. Acceptable for now; revisit if the API ever runs as more than one instance, since sessions would not be shared across them.
- There is no self-registration. The first `Admin` account has to be created some other way (seed script, CLI, or similar); `docs/specs/0001-auth.md` covers how.
- `scrypt` has no accompanying npm package to patch or audit, unlike `bcrypt` or `argon2`; it moves and gets security fixes with Node itself.
- A missing or mismatched `.env` on a new machine now fails at startup for a second reason beyond `DATABASE_URL`: `SESSION_SECRET` is required too.
- Nothing in this ADR has decided how `apps/web` and `apps/api` are actually deployed together in production (same origin behind one host, separate origins, etc.). The dev-only Vite proxy does not answer that; it only removes the question from local development. That is a new decision once a deployment target exists.

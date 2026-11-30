# Spec: Containerization and security hardening

Depends on: `docs/adr/0007-containerization-and-security.md` (the tooling and architecture decisions this spec implements).

## Why this comes next

`apps/api` and `apps/web` only ever run on the host via `pnpm dev`; `compose.yaml` runs just the local MySQL. ADR-0007 decided how to containerize both apps and which baseline security hardening to add. This spec is the concrete implementation ADR-0007 left to a spec, not itself.

## `apps/api` Dockerfile

- Base image `node:24-slim` (ADR-0007).
- Installs with pnpm via Corepack, `--frozen-lockfile`.
- Runs `prisma generate` during the build. This needs `DATABASE_URL` to be present (`apps/api/prisma.config.ts` validates it, per `CLAUDE.md`'s Gotchas) even though `prisma generate` never connects to a database — it only reads `schema.prisma`. The Dockerfile declares `ARG DATABASE_URL` with a placeholder default (e.g. `mysql://placeholder`) used only for this build step; the real `DATABASE_URL` is supplied to the running container at `docker compose up` time and overrides it. No real credential is ever baked into the image.
- Runs directly from TypeScript at container start (`node src/main.ts`), per ADR-0003 — no compile step, no `dist/` output.
- `EXPOSE`s the same port `apps/api` already listens on (`PORT`, default `3000`).

## `apps/web` Dockerfile

- Multi-stage (ADR-0007):
  1. Build stage, `node:24-slim`: installs with pnpm, runs `vite build`, producing `dist/`.
  2. Runtime stage, `nginx:1.29-alpine`: copies `dist/` in, serves it on port `80`.
- nginx config, added at `apps/web/nginx.conf` and copied into the image:
  - `location /api/ { proxy_pass http://api:3000; }` — forwards every API call to the `api` service by its compose service name. `apps/web`'s existing API client already calls `/api/...` (`apps/web/src/api/client.ts`), the same relative path the Vite dev-server proxy already uses, so no frontend code changes.
  - `location / { try_files $uri /index.html; }` — SPA fallback, so a hard refresh on e.g. `/companies/42` still serves the app instead of nginx's own 404.

## `compose.yaml` changes

Add two services alongside the existing `db`:

- `api`: builds from `apps/api`'s new Dockerfile, `depends_on: db`, environment carries `DATABASE_URL` (pointing at the `db` service, not `127.0.0.1`), `SESSION_SECRET`, and any other variable `apps/api/src/config.ts` already validates. Does not publish a host port by itself — only `web` is reached directly; `api` is reached through nginx's proxy, the same one-origin shape ADR-0007 decided.
- `web`: builds from `apps/web`'s new Dockerfile, `depends_on: api`, publishes to a host port (e.g. `127.0.0.1:8080:80`), matching the existing `db` service's pattern of binding to localhost only.

Both new services read their secrets (`SESSION_SECRET`, the database password) from the same `.env` file `db` already uses — no new secret-handling mechanism.

## Security hardening in `apps/api`

- Add `@fastify/helmet` and `@fastify/rate-limit` as dependencies (ADR-0007).
- Register `@fastify/helmet` in `buildApp` (`apps/api/src/http/app.ts`) with its default options — no custom CSP or header overrides unless a specific header breaks an existing test or the manual demo.
- Register `@fastify/rate-limit` scoped to `POST /auth/login` only (not globally), with a limit of 10 requests per minute per IP. That's loose enough that a real user mistyping a password a few times in a row is never affected, and tight enough to slow down scripted credential-stuffing against the one endpoint reachable without a session.
- On exceeding the limit, `@fastify/rate-limit`'s default `429` response is used as-is; no custom error body.

## Out of scope for this spec

- TLS/HTTPS termination. The containerized stack still serves over plain HTTP; `secureCookie` (`BuildAppOptions`, ADR-0004) stays `false`.
- A real deployment target (a cloud host, a reverse proxy in front of this whole compose stack, image publishing to a registry).
- Rate-limiting any endpoint other than `POST /auth/login`.
- CSRF tokens (ADR-0007 already decided `sameSite: "lax"` plus same-origin covers this).
- Running more than one `api` instance, or moving `@fastify/session`'s or `@fastify/rate-limit`'s store out of memory.
- Any change to `apps/web`'s or `apps/api`'s application code beyond registering the two new plugins and reading from the existing config.
- Automatically running `prisma migrate deploy` (or any migration) when the `api` container starts — migrations stay a manual step (`pnpm --filter @mini-crm/api db:migrate`), same as today.

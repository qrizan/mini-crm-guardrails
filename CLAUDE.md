# mini-crm-guardrails

## Summary

A single-tenant CRM for a small sales team: companies, contacts, and deals, with role-based access control and an audit trail for sensitive actions.

Monorepo. React frontend, Node.js backend, Prisma and MySQL. The backend is layered: business logic must not import the web framework or the ORM. Frontend and backend share one API contract.

See `README.md` for the overview, `docs/changelog.md` for the full build history, and `docs/adr/` for the decisions behind the stack.

## Commands

Run from the repository root. Requires Node.js 24. Written and tested with Claude Code 2.1.x.

- `pnpm install`: install dependencies. `--frozen-lockfile` checks that the lockfile is in sync.
- `pnpm typecheck`: TypeScript, all packages.
- `pnpm lint`: ESLint with type-aware rules.
- `pnpm format:check`: Prettier check. `pnpm format` rewrites files.
- `pnpm test`: Vitest, all packages.
- `cp .env.example .env`: create the local environment file. It is git-ignored and holds local credentials.
- `docker compose up -d`: start the local MySQL with the dev and test databases.
- `pnpm --filter @mini-crm/api db:generate`: generate the Prisma client. Run it after `pnpm install` and before typecheck or tests.
- `pnpm --filter @mini-crm/api db:migrate`: create and apply a migration against `mini_crm_dev` (`DATABASE_URL`).
- `pnpm --filter @mini-crm/api db:migrate:test`: apply the already-created migrations to `mini_crm_test` (`DATABASE_URL_TEST`), since `db:migrate` only touches the dev database. Needed before the test suite can use a model for the first time.
- `pnpm --filter @mini-crm/api db:seed-admin`: create the first `Admin` user from `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`. Idempotent; a no-op once any `Admin` exists. Not run automatically.
- `pnpm dev`: starts `apps/api` only. Loads `.env`, validates `DATABASE_URL`, listens on `PORT`/`HOST` (defaults `3000`/`127.0.0.1`).
- `pnpm --filter @mini-crm/web dev`: starts the Vite dev server for `apps/web`, in a separate terminal from `pnpm dev`. Its proxy forwards API requests to `apps/api` so both share one origin. To use the app locally you need this, `pnpm dev`, and `docker compose up -d` all running at once.

## Gotchas

- Prisma is pinned to 7.10.0 and MySQL to 8.4. The npm `latest` tag of `prisma` points to a Prisma 8 release candidate that has no MySQL support, so always install it with an explicit version.
- Prisma 7 does not load `.env` by itself. `apps/api/prisma.config.ts` loads the root `.env` and requires `DATABASE_URL`, including for `db:generate`.
- The Prisma client is generated into `apps/api/src/infrastructure/prisma/generated` and is git-ignored. A fresh clone has no client until `db:generate` runs.
- MySQL init scripts in `docker/mysql/init` run only when the data volume is empty. After changing one, run `docker compose down -v` (this deletes the local data) and start again.
- MySQL's `caching_sha2_password` authentication cache lives in the running `mysqld` process, not in the container's disk state. Any restart of the process (`docker compose restart`, a host reboot, `down` then `up` on the same volume) clears it, and the next connection needs an RSA key exchange that hangs without `allowPublicKeyRetrieval=true` in the connection string. Both `DATABASE_URL` and `DATABASE_URL_TEST` in `.env.example` carry the flag for this reason.
- Tests run against `mini_crm_test`: the Vitest config overrides `DATABASE_URL` with `DATABASE_URL_TEST`. Running the tests needs Docker.
- pnpm blocks dependency install scripts. Only `@prisma/engines` is allowed, in `allowBuilds` in `pnpm-workspace.yaml`.
- The pre-commit hook (husky) runs `gitleaks git --staged`, then `pnpm format:check` and `pnpm lint`. `pnpm install` sets up the hook but does not install gitleaks: install the 8.30.1 release binary yourself, or every commit is rejected with "command not found". See `docs/adr/0002-pre-commit-checks.md`.
- `apps/api` runs directly from TypeScript at runtime, using Node 24's native type stripping instead of a separate compile step. This forbids `enum`, a `namespace` with runtime code, constructor parameter properties, and `paths` in `tsconfig.json`; any of those needs a real build step, which is a new ADR. `apps/web` is unaffected; it still builds with `vite build`.

## Working rules

- Non-trivial task: explore and write a plan first, then wait for approval.
- Agent never runs commands directly, including read-only ones like `git diff` or `gh pr checks`; it prints the exact command and a human runs it.
- Write and run the test first. DO NOT change or delete an existing test without permission.
- Do not add a new dependency without permission.
- Keep changes small and focused; refactoring goes in a separate commit.
- Run typecheck, lint, format check, and tests before saying the work is done.
- Never skip the pre-commit hook (`--no-verify`, `HUSKY=0`). If it fails, fix the cause.

## Security

- Validate input at the boundary. Parameterized queries only.
- Check authorization in every endpoint, including ownership of the record.
- Never write a secret into code, logs, or fixtures.

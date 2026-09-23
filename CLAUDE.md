# mini-crm

## Summary

A single-tenant CRM for a small sales team: companies, contacts, and deals, with role-based access control and an audit trail for sensitive actions.

Monorepo. React frontend, Node.js backend, Prisma and MySQL. The backend is layered: business logic must not import the web framework or the ORM. Frontend and backend share one API contract.

See `README.md` for the current status and `docs/adr/` for the decisions behind the stack.

## Commands

Run from the repository root. Requires Node.js 24.

- `pnpm install`: install dependencies. `--frozen-lockfile` checks that the lockfile is in sync.
- `pnpm typecheck`: TypeScript, all packages.
- `pnpm lint`: ESLint with type-aware rules.
- `pnpm format:check`: Prettier check. `pnpm format` rewrites files.
- `pnpm test`: Vitest, all packages.

## Working rules

- Non-trivial task: explore and write a plan first, then wait for approval.
- Write and run the test first. DO NOT change or delete an existing test without permission.
- Do not add a new dependency without permission.
- Keep changes small and focused; refactoring goes in a separate commit.
- Run typecheck, lint, format check, and tests before saying the work is done.

## Security

- Validate input at the boundary. Parameterized queries only.
- Check authorization in every endpoint, including ownership of the record.
- Never write a secret into code, logs, or fixtures.

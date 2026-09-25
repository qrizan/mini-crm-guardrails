# mini-crm

A CRM for a small sales team. Companies, contacts, and deals live in one place instead of spreadsheets, with role-based access control and an audit trail for sensitive actions.

One organisation per installation (single tenant).

## Status

Setup in progress. The only behavior so far is a health endpoint.

In place: the monorepo skeleton (`apps/api` with backend layer folders, `apps/web` with a placeholder page) and the local checks. Requires Node.js 24; the pnpm version is pinned in `package.json`. After `pnpm install`, typecheck, lint, format check, and tests each run as one command from the root (see the scripts in `package.json`). A lint rule stops business logic from importing the web framework or the ORM. The API has a `GET /health` endpoint, covered by a test. A local MySQL with separate dev and test databases starts with `docker compose up -d`. The API has a Prisma setup, a config loader that validates `DATABASE_URL`, and a Prisma client factory tested against the test database. A pre-commit hook runs a secret scan on the staged changes, then the format check and lint. It needs gitleaks 8.30.1 installed locally; `pnpm install` sets up the hook but does not provide gitleaks. `CLAUDE.md` lists the commands and the setup steps that are easy to miss.

The application cannot be run yet: no command starts the server, so the config loader is not called at startup.

Not yet in place: CI and branch protection on `main`. Until CI exists, a commit made with the hook skipped is not checked.

Next: CI that repeats the same checks.

## Users

| Role    | Access                                          |
| ------- | ----------------------------------------------- |
| Admin   | Manages users and roles. Reads the audit trail. |
| Manager | Reads and manages all CRM data.                 |
| Sales   | Manages their own CRM data.                     |

## Fixed technical constraints

These were decided before the repository was created. Changing any of them requires a new ADR.

- Frontend: React
- Backend: Node.js
- ORM and database: Prisma and MySQL
- Repository layout: monorepo holding frontend, backend, and shared packages
- Backend architecture: layered. Business logic must not import the web framework or the ORM.
- API contract: one source of truth, used by both frontend and backend.
- New tools must be mature and widely used, and each addition must be justified.

The rest of the stack was chosen in `docs/adr/0001-baseline-stack.md`: TypeScript in strict mode, pnpm workspaces, Prettier, ESLint, Vitest, Fastify, Vite, and a local MySQL run with Docker Compose.

## Documentation

| Path                               | Contents                                                     |
| ---------------------------------- | ------------------------------------------------------------ |
| `CLAUDE.md`                        | Working rules for AI-assisted development in this repository |
| `docs/ai-policy.md`                | AI usage policy: models, data handling, agent limits         |
| `docs/adr/`                        | Architecture decisions, with `template.md`                   |
| `docs/specs/`                      | Feature specifications (empty)                               |
| `docs/api/`                        | API contract (empty)                                         |
| `.github/pull_request_template.md` | Pull request checklist                                       |

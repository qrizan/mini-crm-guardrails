# mini-crm

A CRM for a small sales team. Companies, contacts, and deals live in one place instead of spreadsheets, with role-based access control and an audit trail for sensitive actions.

One organisation per installation (single tenant).

## Status

Setup in progress. No application code yet.

The repository currently holds the working agreement only: the context file for AI-assisted development, permission rules, the AI usage policy, and templates for architecture decisions and pull requests.

There is nothing to install or run.

Next: the monorepo skeleton, where `install`, `typecheck`, `lint`, `format:check`, and `test` each run as one command.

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

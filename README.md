# mini-crm

A small, single-tenant CRM for companies, contacts, and deals, built almost entirely by an AI coding agent, as a practical case study in doing that with real guardrails.

## What this is

- A personal learning / portfolio project, not a product, not meant for production use.
- No license granted to reuse the code as-is. The code is here to read, not to run as a service.
- What's actually useful here: the workflow, not the CRM. See [WORKFLOW.md](WORKFLOW.md).

## Why

AI can write code fast, but it can also be confidently wrong: missing a check, claiming "tests pass" when they don't, or drifting from an instruction. The goal here: **no code counts as done just because an AI wrote it and said it works.** Before anything merges, and before anything would ever be deployed, it passes through gates that don't rely on "the AI says so":

| Risk                        | Gate                                             | Runs where          |
| --------------------------- | ------------------------------------------------ | ------------------- |
| Bad formatting              | Prettier                                         | pre-commit, then CI |
| Lint / type errors          | ESLint, `tsc`                                    | pre-commit, then CI |
| Leaked secrets              | gitleaks                                         | pre-commit, then CI |
| Broken behavior             | Vitest, written before the implementation        | local, then CI      |
| Missing authorization check | human reads the diff and the reviewed spec first | before merge        |

Each gate runs **twice**: once locally, in the pre-commit hook, and again in CI against the commit that actually landed. The local run has a real blind spot (it checks the working tree, not what's actually staged, see `WORKFLOW.md`), so CI is what actually guarantees the gate held.

## How it was built

```mermaid
flowchart LR
    A["Spec + ADR\n(human reviews)"] --> B["Test written first"]
    B --> C["AI implements"]
    C --> D["Gates: typecheck · lint\nformat · test"]
    D --> E["Manual demo"]
    E --> F["Pull request"]
    F --> G["CI re-runs gates\non the real commit"]
    G --> H["Human merges"]
```

The full set of working rules behind this diagram, including why the agent never runs its own commands, and the one time it broke that rule anyway, is in [WORKFLOW.md](WORKFLOW.md).

## Features

- Companies, contacts, and deals, each with full CRUD and soft delete
- Role-based access control (Admin / Manager / Sales), checked on every endpoint
- Audit trail: actor, action, entity, timestamp, on every create/update/delete
- Session-based auth, scrypt-hashed passwords, no self-registration
- User management (Admin-only)
- One frontend screen per entity, Tailwind CSS + DaisyUI
- `apps/api` and `apps/web` containerized, non-root, on segmented Docker networks
- `@fastify/helmet`, rate-limited login, secret scanning in pre-commit and CI

## Structure

```
mini-crm/
├── apps/
│   ├── api/                  Fastify + Prisma + MySQL
│   │   └── src/
│   │       ├── domain/          business logic (no Fastify or Prisma imports)
│   │       ├── application/     use cases, calling into domain + infrastructure
│   │       ├── http/             Fastify routes and plugins
│   │       ├── infrastructure/   Prisma client
│   │       ├── config.ts
│   │       └── main.ts
│   └── web/                  React + Vite + Tailwind/DaisyUI
│       └── src/
│           ├── routes/           one page per screen, test alongside each
│           ├── companies/ contacts/ deals/ users/   shared form components
│           ├── auth/             CurrentUser context
│           └── api/              fetch client
├── docs/
│   ├── adr/              architecture decisions
│   ├── specs/             one spec per feature, written before it was built
│   └── changelog.md       build log, in order
├── compose.yaml           db + api + web
└── CLAUDE.md               commands, gotchas, working rules
```

## Stack

| Layer          | Choice                   |
| -------------- | ------------------------ |
| Frontend       | React, react-router      |
| Backend        | Node.js, Fastify         |
| ORM / database | Prisma, MySQL            |
| Styling        | Tailwind CSS, DaisyUI    |
| Repository     | pnpm workspaces monorepo |

Full rationale in `docs/adr/0001-baseline-stack.md`. Fixed, changeable only with a new ADR: layered backend (business logic never imports the framework or the ORM), one API contract for both apps, every dependency mature and justified.

## Roles

| Role    | Access                                          |
| ------- | ----------------------------------------------- |
| Admin   | Manages users and roles. Reads the audit trail. |
| Manager | Reads and manages all CRM data.                 |
| Sales   | Manages only their own CRM data.                |

## Running it

```bash
cp .env.example .env            # edit with real values
docker compose up -d db
pnpm install
pnpm --filter @mini-crm/api db:generate
pnpm --filter @mini-crm/api db:migrate
pnpm --filter @mini-crm/api db:seed-admin

pnpm dev                              # apps/api
pnpm --filter @mini-crm/web dev       # apps/web, separate terminal
```

Full command reference and gotchas: `CLAUDE.md`. Running it fully containerized: `DEPLOYMENT.md`.

## Docs

| File                | What's in it                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `WORKFLOW.md`       | The real build process, including what broke, and the actual commands used to ship a change |
| `SECURITY.md`       | What security measures exist, and what doesn't                                              |
| `DEPLOYMENT.md`     | Docker Compose setup and the commands used                                                  |
| `CLAUDE.md`         | Commands, gotchas, working rules                                                            |
| `docs/ai-policy.md` | AI usage policy                                                                             |
| `docs/changelog.md` | Build log, feature by feature                                                               |
| `docs/adr/`         | Architecture decisions                                                                      |
| `docs/specs/`       | Feature specs                                                                               |
| `docs/api/`         | API contract (empty)                                                                        |

## Status

Everything above is built. Two things left open on purpose: `User` deactivation, and branch protection plus CodeQL (blocked by GitHub plan limits on a private repo). Details in `docs/changelog.md`.

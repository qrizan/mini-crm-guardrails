# mini-crm-guardrails

This is a small, single-tenant CRM (companies, contacts, deals) built almost entirely by an AI coding agent, documented here as a practical case study in doing that with real guardrails.

[![CI](https://github.com/qrizan/mini-crm-guardrails/actions/workflows/ci.yml/badge.svg)](https://github.com/qrizan/mini-crm-guardrails/actions/workflows/ci.yml)

## What this is

- A small CRM (companies, contacts, deals, RBAC, audit trail) built almost entirely by an AI coding agent, under a workflow meant to catch what the AI gets wrong before it ships.
- A personal learning / portfolio project: not running anywhere, not meant for production use.
- What's actually useful here: the workflow and the decisions behind it, not the CRM itself. See [WORKFLOW.md](docs/WORKFLOW.md).

## Why

AI can write code fast, but it can also be confidently wrong: missing a check, claiming "tests pass" when they don't, or drifting from an instruction. The goal here: **no code counts as done just because an AI wrote it and said it works.** Before anything merges, and before anything would ever be deployed, it passes through gates that don't rely on "the AI says so":

| Risk                        | Gate                                             | Runs where          |
| --------------------------- | ------------------------------------------------ | ------------------- |
| Bad formatting              | Prettier                                         | pre-commit, then CI |
| Lint errors                 | ESLint                                           | pre-commit, then CI |
| Type errors                 | `tsc`                                            | local, then CI      |
| Leaked secrets              | gitleaks                                         | pre-commit, then CI |
| Broken behavior             | Vitest, written before the implementation        | local, then CI      |
| Missing authorization check | human reads the diff and the reviewed spec first | before merge        |

Each gate runs **twice**: the pre-commit hook catches formatting, lint, and secrets automatically; typecheck and tests are run manually first (see `docs/WORKFLOW.md`). CI then re-runs everything against the commit that actually landed. The pre-commit hook has a real blind spot too (it checks the working tree, not what's actually staged), so CI is what actually guarantees every gate held.

## How it was built

```mermaid
sequenceDiagram
    participant Human
    participant Agent as AI agent
    participant CI

    Agent->>Human: Spec + ADR draft
    Human->>Human: Reviews, approves
    Agent->>Agent: Test, then implementation
    Human->>Human: Reads the diff, runs the gates, demos it
    Human->>CI: Pull request
    CI->>CI: Re-runs the gates on the real commit
    Human->>Human: Merges
```

The full set of working rules behind this diagram, including why the agent never runs its own commands, and the one time it broke that rule anyway, is in [WORKFLOW.md](docs/WORKFLOW.md).

## Features

- Companies, contacts, and deals, each with full CRUD and soft delete
- Role-based access control (Admin / Manager / Sales), checked on every endpoint
- Audit trail: actor, action, entity, timestamp, on every create/update/delete
- Session-based auth, scrypt-hashed passwords, no self-registration
- User management (Admin-only)
- One frontend screen per entity, Tailwind CSS + DaisyUI
- `apps/api` and `apps/web` containerized, non-root, on segmented Docker networks
- `@fastify/helmet`, rate-limited login, secret scanning in pre-commit and CI

![Admin view: user management with role assignment](docs/screenshots/admin.png)

![Sales view: scoped to the company you own](docs/screenshots/sales.png)

## Structure

```
mini-crm-guardrails/
├── .claude/
│   └── settings.json     tool permissions: denies reading/editing .env, asks before git push/pnpm add/migrate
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
│   ├── api/               API contract (empty)
│   ├── specs/             one spec per feature, written before it was built
│   ├── screenshots/       images used in these docs
│   ├── ai-policy.md       AI usage policy
│   ├── changelog.md       build log, in order
│   ├── WORKFLOW.md        the real build process
│   ├── SECURITY.md        what security measures exist
│   └── DEPLOYMENT.md      Docker Compose setup
├── compose.yaml           db + api + web
└── CLAUDE.md              commands, gotchas, working rules
```

## Stack

| Layer          | Choice                   |
| -------------- | ------------------------ |
| Frontend       | React, react-router      |
| Backend        | Node.js, Fastify         |
| ORM / database | Prisma, MySQL            |
| Styling        | Tailwind CSS, DaisyUI    |
| Repository     | pnpm workspaces monorepo |

Full rationale in `docs/adr/0001-baseline-stack.md`. These are fixed: layered backend (business logic never imports the framework or the ORM), one API contract for both apps, every dependency mature and justified. Changing any of them needs a new ADR.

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

Full command reference and gotchas: `CLAUDE.md`. Running it fully containerized: `docs/DEPLOYMENT.md`.

## Docs

| File                 | What's in it                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `docs/WORKFLOW.md`   | The real build process, including what broke, and the actual commands used to ship a change |
| `docs/SECURITY.md`   | What security measures exist, and what doesn't                                              |
| `docs/DEPLOYMENT.md` | Docker Compose setup and the commands used                                                  |
| `CLAUDE.md`          | Commands, gotchas, working rules                                                            |
| `docs/ai-policy.md`  | AI usage policy                                                                             |
| `docs/changelog.md`  | Build log, feature by feature                                                               |
| `docs/adr/`          | Architecture decisions                                                                      |
| `docs/specs/`        | Feature specs                                                                               |
| `docs/api/`          | API contract (empty)                                                                        |

## Status

Everything above is built. Two things left open on purpose: `User` deactivation, and branch protection plus CodeQL (blocked by GitHub plan limits on a private repo) — details in `docs/changelog.md`. Accepted security trade-offs (not pending, by design) are listed separately in `docs/SECURITY.md`.

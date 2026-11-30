# ADR-0003: CI pipeline, API runtime, and deferred SAST

Status: Accepted

## Context

Phase 0 adds a CI workflow that repeats the local gates on every pull request, plus SAST and SCA. Building it raised two decisions that were not settled yet: whether `apps/api` needs a compile step before it can run anywhere but a developer's machine, and whether SAST can be turned on given the repository's current plan and visibility.

The same selection criteria as ADR-0001 apply, in the same order: supported release, compatibility with the rest of the stack, wide use and maturity, and the fewest moving parts.

Versions and plan details were read from the Node.js documentation, the npm registry, and GitHub's own documentation on 2026-09-26.

## Options considered

| Category    | Chosen                                                         | Also considered               | Why not                                                                                                                                                                                                                                                            |
| ----------- | -------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API runtime | Run TypeScript directly, using Node 24's native type stripping | Compile with `tsc` to `dist/` | Type stripping has been stable, not experimental, since Node 24.12.0; the pinned runtime (24.x) is past that. A separate compile step is one more moving part this project does not need yet, and nothing in `apps/api` today needs what type stripping cannot do. |
| CI database | GitHub Actions service container, `mysql:8.4.11`               | A hosted or managed database  | The version has to match `compose.yaml` exactly, and a service container is disposable per run, same as local Docker.                                                                                                                                              |
| SAST        | Deferred until the repository is public or the plan changes    | Enable CodeQL now             | CodeQL's code scanning is free by default only for public repositories. On a private repository it requires GitHub Advanced Security, which can only be purchased on a Team or Enterprise plan. This repository is private, on the Free plan.                      |
| SCA         | Dependabot alerts and security updates, enabled now            | Defer this too                | Both are free on every plan and every repository visibility, unlike code scanning. There is no reason to wait.                                                                                                                                                     |

## Decision

`apps/api` runs directly from TypeScript. No `enum`, no `namespace` with runtime code, no constructor parameter properties, and no `paths` in `tsconfig.json` anywhere in `apps/api`: none of these survive type stripping, and using one is a new ADR that adds a real build step. `apps/web` is unaffected; it still builds with `vite build`, because bundling browser code is a different problem from running TypeScript in Node.

`.github/workflows/ci.yml` runs on every pull request against `main`: install with a frozen lockfile, generate the Prisma client, typecheck, lint, format check, test, build, then scan for secrets. The MySQL service container's connection string sets `allowPublicKeyRetrieval=true`; see Consequences for why. The secret scan uses `gitleaks detect --source .` against the checked-out working tree, the same 8.30.1 release as the pre-commit hook, verified against its published checksum the same way.

SAST is not enabled. Dependabot alerts and security updates are enabled directly in the repository's settings, outside this pipeline.

## Consequences

- Adding an `enum`, a stateful `namespace`, constructor parameter properties, or a tsconfig path alias anywhere in `apps/api` breaks it at runtime, not at typecheck, because type stripping only erases types and does not transform code.
- Type stripping only erases type annotations; it does not give Node the TypeScript-specific module resolution that maps a relative `./foo.js` specifier onto a sibling `foo.ts` file. Vitest's own resolver does that mapping, which is why every test file could use `.js`-style relative imports and still run. Confirmed 2026-10-23: `node src/main.ts`, the first file actually run by `node` instead of Vitest, failed with `ERR_MODULE_NOT_FOUND` on its own `./config.js` and `./http/app.js` imports. Fixed by writing those two specifiers with an explicit `.ts` extension and adding `allowImportingTsExtensions: true` to `apps/api/tsconfig.json` (valid alongside the existing `noEmit: true`). Existing files keep `.js`-style relative imports, since they only ever run under Vitest; only code `node` runs directly needs the `.ts` extension.

This recurred twice more, 2026-10-27, as the auth feature grew `main.ts`'s real import graph: `infrastructure/prisma/client.ts` (reached once `main.ts` started building a Prisma client) and `http/app.ts`, `application/authenticate.ts`, `application/currentUser.ts` (reached once `main.ts` started building the app with real dependencies instead of none). Each time, the fix was the same: change that file's own value-import specifiers to `.ts`. A file is only at risk the first time something `node` runs directly ends up importing it — a type-only import (`import type { ... }`) is erased before the module loader ever sees the specifier, so it never needs this. There is no automated check for this; it is caught by actually running `pnpm dev` and exercising the routes, which is why that is part of verifying this kind of change, not just the test suite.

- Every CI run starts from a fresh MySQL container, so the `app` user has never authenticated on it before. MySQL 8.4's default authentication plugin, `caching_sha2_password`, only skips its RSA key exchange for a connection that has already authenticated once; a first-ever connection needs the exchange, which needs `allowPublicKeyRetrieval` on an unencrypted connection. Local development hits this too: the authentication cache lives in the running `mysqld` process, not the container's disk state, so any restart of the process clears it. Confirmed 2026-09-28: restarting the local MySQL container and running the test suite immediately reproduced the same 15-second timeout; adding `allowPublicKeyRetrieval=true` to `DATABASE_URL` and `DATABASE_URL_TEST` in `.env` fixed it, and `.env.example` now carries the flag.
- The secret scan in CI reads the files on disk after checkout, not the full commit history. It exists to catch a secret that reached `main` through a bypassed pre-commit hook (`--no-verify`, `HUSKY=0`), not to audit history; a history audit is a separate task.
- No SAST runs until the repository is public or the GitHub plan changes. Until then, type checking, the layering rule from ADR-0001, and code review are the only defenses against the class of bugs CodeQL would catch.
- The pinned gitleaks version has to be updated in the pre-commit hook and in `ci.yml` together, or the two drift apart.
- Branch protection on `main` has the same plan-and-visibility limit as SAST: the REST API for it returns 403 ("Upgrade to GitHub Pro or make this repository public to enable this feature") on a private repository on the Free plan. Until the repository is public or the plan changes, nothing enforces pull requests, passing status checks, or a block on force pushes to `main`.

## Update (2026-11-30)

The repository went public, lifting both deferrals above. No new decision was needed, since both were already the plan once the blocker cleared:

- CodeQL is enabled via GitHub's default setup (its own query suite and schedule, not part of `ci.yml`).
- Branch protection on `main` requires the `ci` status check to pass and the branch to be up to date, enforced for admins too, with force pushes and branch deletion blocked.

# ADR-0001: Baseline stack and tooling

Status: Accepted

## Context

The brief fixes React, Node.js, Prisma, MySQL, a monorepo layout, and a layered backend. Everything else is open: language, package manager, formatter, linter, test runner, backend framework, frontend build tool, and how the local database runs.

These choices have to be made before any application code exists, because the repository layout and the local gates depend on them.

Selection criteria, in order:

1. Supported release. Runtimes and databases run on an LTS line that is still maintained. Libraries run on a stable major, never a release candidate, and on a line that still receives patches. A version that no longer does is taken only when another tool in this stack cannot work with the current one, and the reason is recorded here.
2. Compatible with the rest of the stack, checked from peer dependency ranges rather than from version numbers.
3. Widely used and mature, judged from the official release pages, the npm registry, and the Stack Overflow Developer Survey.
4. Fewest moving parts. One tool that covers a category beats two that overlap.

Versions and peer dependency ranges below were read from the npm registry and the Node.js release page on 2026-09-23.

## Options considered

| Category            | Chosen                           | Also considered                         | Why not                                                                                                                                                                                                                            |
| ------------------- | -------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime             | Node.js 24 LTS                   | Node.js 26                              | 26 is Current, not LTS. 24 is Active LTS until ~May 2028.                                                                                                                                                                          |
| Language            | TypeScript 6.0.3, `strict: true` | JavaScript with JSDoc, TypeScript 7.0.2 | A shared API contract between frontend and backend is enforceable in the type system. JSDoc gives weaker guarantees for the same effort. TypeScript 7 is the current release but cannot be linted; see "TypeScript version" below. |
| Package manager     | pnpm 12.5.1                      | npm, Yarn                               | pnpm workspaces are first-class and pnpm refuses to resolve undeclared dependencies, which keeps the backend layers from importing across boundaries by accident.                                                                  |
| Formatter           | Prettier 3.9.9                   | ESLint stylistic rules                  | Formatting handled by one tool that has no opinions to argue about.                                                                                                                                                                |
| Linter              | ESLint 10.11.0, flat config      | Biome                                   | ESLint runs type-aware rules, which catch bugs the type checker alone does not, such as floating promises. Biome has no equivalent. Both can enforce the layering rule, which only reads import paths.                             |
| Test runner         | Vitest 5.0.1                     | Jest, node:test                         | Vitest shares the Vite config and runs TypeScript without a separate transform step. One runner for frontend and backend.                                                                                                          |
| Backend framework   | Fastify 5.12.5                   | Express 5.2.1                           | Fastify validates requests and responses from JSON Schema out of the box, which serves the single API contract the brief requires. Express needs a separate validation library for the same result.                                |
| Frontend build tool | Vite 8.3.0                       | Next.js                                 | The product is an internal tool behind a login. Server-side rendering is not needed, and Next.js would decide the backend architecture that the brief has already fixed.                                                           |
| ORM                 | Prisma 7.10.0                    | Prisma 8                                | Prisma is fixed by the brief. Version 7 is not: Prisma 8 has no MySQL library yet, and on npm it is still a release candidate. See "Prisma version" below.                                                                         |
| Local database      | Docker Compose, MySQL 8.4        | MySQL 9.7, installing MySQL on the host | 8.4 and 9.7 are both LTS lines, but Prisma 7 lists MySQL support up to 8.4 only. Docker keeps dev and test databases separate, identical on every machine, and removable with one command.                                         |

## Prisma version

Prisma 8 is a rewrite that ships one library per database. As of 2026-09-23 it has libraries for PostgreSQL, MongoDB, and SQLite. MySQL is listed as "coming soon, planned next", so Prisma 8 cannot connect to this project's database at all.

The npm `latest` dist-tag for `prisma` points at `8.0.0-rc.15`. Running `npm install prisma` without a version therefore installs a release candidate that does not support MySQL.

Prisma 7 supports MySQL and receives bug fixes and security updates for 18 months after Prisma 8 reaches general availability.

Prisma is pinned to `7.10.0`. Moving to Prisma 8 waits for a released MySQL library and is a separate ADR.

## TypeScript version

TypeScript 7.0.2 is the current release. It no longer exposes the programmatic compiler API that `typescript-eslint` uses to parse TypeScript, so ESLint cannot lint this codebase on TypeScript 7. The latest `typescript-eslint` release on 2026-09-23 is 8.70.1, which declares `typescript: ">=4.8.4 <6.1.0"` as a peer dependency. Its maintainers have published no target version for TypeScript 7 support.

TypeScript is pinned to `6.0.3`. It was published on 2026-04-16 and receives no further patches. TypeScript has no long-term support line; fixes land only in the current release.

That cost is accepted rather than hidden. TypeScript is a build tool and is not shipped, so a frozen patch line does not reach the product. Moving to TypeScript 7 today would instead mean giving up type-aware linting, which is a check this repository relies on.

Revisit when `typescript-eslint` supports TypeScript 7. That is a new ADR, and TypeScript moves with it.

## Decision

Adopt the stack in the "Chosen" column.

Exact versions are pinned in `package.json` and the lockfile. That is the source of truth; this ADR records the reasoning, not the numbers.

React is fixed by the brief and no version is chosen here. It is pinned when the skeleton is created, on the same criteria as the tools above.

Business logic must not import Fastify or Prisma. This holds as a lint rule rather than a convention: `@typescript-eslint/no-restricted-imports`, configured in `eslint.config.mjs` for `apps/api/src/domain` and `apps/api/src/application`. It replaces the base ESLint rule because the base rule does not handle `import type`, which would let the layers depend on Fastify and Prisma types. The patterns match path segments as well as package names, so a relative import into the generated client under `infrastructure/prisma/generated` is caught too. A project file that re-exports the ORM under another name is not.

## Consequences

- Node.js 24 is the supported line until ~May 2028. Upgrading past it is a new ADR.
- Prisma stays on 7.x, and MySQL stays on 8.4 as long as it does. Both move together in a new ADR once Prisma 8 ships a MySQL library.
- `prisma` and `@prisma/client` must always be installed with an explicit version. The default tag is wrong for this project.
- Vitest and Vite share one configuration, so a change to the build affects the tests.
- Choosing Fastify means the API contract is written as JSON Schema. Frontend types are generated from it rather than hand-written.
- Running tests requires Docker.
- TypeScript stays on 6.0.3, which is no longer patched, until `typescript-eslint` supports TypeScript 7. Both move together in a new ADR.

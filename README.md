# mini-crm

A CRM for a small sales team. Companies, contacts, and deals live in one place instead of spreadsheets, with role-based access control and an audit trail for sensitive actions.

One organisation per installation (single tenant).

## Status

Every planned feature below is built; the paragraphs that follow trace how, in build order. See the summary at the end of this section for the current state as a whole, and "Next" at the end of this file for what remains deliberately open.

The first step was the monorepo skeleton (`apps/api` with backend layer folders, `apps/web` with its first screens — see Auth UI below) and the local checks. Requires Node.js 24; the pnpm version is pinned in `package.json`. After `pnpm install`, typecheck, lint, format check, and tests each run as one command from the root (see the scripts in `package.json`). A lint rule stops business logic from importing the web framework or the ORM. The API has a `GET /health` endpoint, covered by a test. A local MySQL with separate dev and test databases starts with `docker compose up -d`. The API has a Prisma setup, a config loader that validates `DATABASE_URL`, and a Prisma client factory tested against the test database. A pre-commit hook runs a secret scan on the staged changes, then the format check and lint. It needs gitleaks 8.30.1 installed locally; `pnpm install` sets up the hook but does not provide gitleaks. `CLAUDE.md` lists the commands and the setup steps that are easy to miss.

`pnpm dev` starts the API: it loads `.env`, validates `DATABASE_URL`, and listens on `PORT` (default 3000) and `HOST` (default `127.0.0.1`).

Authentication is in place (`docs/specs/0001-auth.md`, `docs/adr/0004-authentication.md`): `POST /auth/login`, `POST /auth/logout`, and `GET /auth/me`, backed by a session cookie and scrypt-hashed passwords. There is no self-registration; the first `Admin` comes from `pnpm --filter @mini-crm/api db:seed-admin`. The Vite dev server proxies API requests so the SPA and the API share one origin in development.

`Company` is the first CRM entity (`docs/specs/0002-companies.md`): `POST /companies`, `GET /companies`, `GET /companies/:id`, and `PATCH /companies/:id`. A Manager can read and write every company; a Sales rep is limited to the companies they own (`ownerId`), and a request for another rep's company returns `404` rather than `403` to avoid revealing it exists. There is no delete yet, deferred to its own spec; the audit trail is covered below.

`Contact` comes next (`docs/specs/0003-contacts.md`): `POST /contacts`, `GET /contacts`, `GET /contacts/:id`, and `PATCH /contacts/:id`. Every contact belongs to exactly one `Company` and has its own `ownerId`, independent of the company's owner. Access follows the same Manager/Sales split as `Company`; creating a contact additionally requires the given `companyId` to resolve to a company the current user can already see, otherwise `404`. `GET /contacts` takes an optional `companyId` filter. No delete, and no reassigning `ownerId` or `companyId` after creation.

`Deal` closes out the three CRM entities (`docs/specs/0004-deals.md`): `POST /deals`, `GET /deals`, `GET /deals/:id`, and `PATCH /deals/:id`. Every deal belongs to exactly one `Contact` and has its own `ownerId`, independent of the contact's owner. Access follows the same Manager/Sales split; creating a deal additionally requires the given `contactId` to resolve to a contact the current user can already see, otherwise `404`. `GET /deals` takes an optional `contactId` filter. A deal's `stage` (`OPEN`/`WON`/`LOST`) drives `closedAt`, set automatically when it moves to `WON` or `LOST` and cleared when it moves back to `OPEN`; `closedAt` is never client-settable. No delete, and no reassigning `ownerId` or `contactId` after creation.

The audit trail (`docs/specs/0005-audit-trail.md`) logs every create and update on `Company`, `Contact`, and `Deal`. Each `AuditLogEntry` records the actor, the action (`CREATE`/`UPDATE`), the entity type and id, and the timestamp — metadata only, no before/after diff. `GET /audit-log` is Admin-only (`403` for Manager and Sales, `401` without a session), with optional `entityType`/`entityId` filters, newest entries first. The business write and the audit write are two separate, non-transactional calls; that gap is accepted and documented in the spec rather than solved.

User management (`docs/specs/0006-user-management.md`) lets an Admin create users and change their role: `POST /users`, `GET /users`, `GET /users/:id`, and `PATCH /users/:id`, all Admin-only (`403` for Manager and Sales, `401` without a session). Creating a user sets email, password, and role directly; the password is hashed the same way as login, and a duplicate email returns `409`. `PATCH /users/:id` changes only the role; an Admin cannot change their own role (`400`). Both actions are recorded in the audit trail as entity type `USER`.

Auth UI (`docs/specs/0007-auth-ui.md`, `docs/adr/0005-frontend-architecture.md`) is `apps/web`'s first real screen: a login page, a `CurrentUser` context populated from `GET /auth/me` and kept in sync by login/logout, `react-router` guards that redirect signed-out visitors away from protected routes and signed-in visitors away from `/login`, and a minimal signed-in shell with a logout action. Routing, server state, and component testing choices (`react-router`, a thin `fetch` client, no caching library yet, Testing Library) are recorded in ADR-0005.

Company UI (`docs/specs/0008-company-ui.md`) is the first CRM screen: a list at `/companies`, a create form at `/companies/new`, and a detail page at `/companies/:id` that switches the same shared form in place for editing instead of a separate route. The UI does no client-side role filtering; it renders whatever the API returns, including the generic error an Admin sees from the `403` on every company endpoint. A `404` (unknown id, or a Sales rep's request for another rep's company) renders as "Company not found," matching the backend's intent not to reveal which case it is.

Contact UI (`docs/specs/0009-contact-ui.md`) is the second CRM screen, following the same pattern: a list at `/contacts`, a create form at `/contacts/new`, and a detail page at `/contacts/:id` with the same in-place edit. Since every contact belongs to a company, `companyId` is required to create one; this version has no company picker, so it only ever arrives via a "New contact" link on a company's detail page (which also gains a "Contacts" link, scoping the list to that company). Role and 404 handling match Company UI exactly.

Deal UI (`docs/specs/0010-deal-ui.md`) is the third and last CRM screen, closing out companies, contacts, and deals on the frontend: a list at `/deals`, a create form at `/deals/new`, and a detail page at `/deals/:id` with the same in-place edit. `contactId` is required to create a deal and, following the same pattern as `companyId` on Contact UI, only ever arrives via a "New deal" link on a contact's detail page (which also gains a "Deals" link). Two fields have no Company/Contact equivalent: `stage` (an `OPEN`/`WON`/`LOST` select) and `closedAt`, shown read-only and derived automatically by the backend from `stage`. Role and 404 handling match Company UI and Contact UI exactly.

User management UI (`docs/specs/0011-user-management-ui.md`) is the fourth and last screen, closing out `apps/web`: a list at `/users`, a create form at `/users/new`, and a detail page at `/users/:id` with the role edited in place. Create and edit are deliberately not the same form here — `POST /users` takes email, password, and role, `PATCH /users/:id` only role — so, unlike Company/Contact/Deal UI, there is no shared form component between them. The one piece of UI behaviour not driven purely by rendering the API's response: `UserDetailPage` hides its "Edit" button when viewing your own user, since `PATCH /users/:id` always rejects changing your own role with `400` — the same kind of guard rail as `closedAt` on Deal UI, known from data already on hand rather than duplicating server-side authorization. Role and 404 handling (a generic error on `403`, "User not found." on `404`) match the rest of the frontend.

Delete (`docs/specs/0012-delete.md`) closes the one CRUD operation missing from `Company`, `Contact`, and `Deal`: `DELETE /companies/:id`, `DELETE /contacts/:id`, and `DELETE /deals/:id`, under the same role and ownership rules as every other endpoint on these entities. It's a soft delete — a `deletedAt` timestamp, the same shape as `Deal.closedAt` — so a deleted row disappears from every list and `GET /:id` on it returns `404`, but nothing is removed from the database and nothing cascades: deleting a company with an active contact, or a contact with an active deal, is rejected with `409` rather than taking its children down with it. Logged in the audit trail as a new `DELETE` action. `User` delete/deactivation is intentionally excluded, left for its own spec.

Delete UI (`docs/specs/0013-delete-ui.md`) puts a "Delete" button next to "Edit" on all three CRM detail pages. It confirms with the browser's native `window.confirm`, then calls the matching `DELETE` endpoint; on success it navigates somewhere the deleted row's siblings are still visible rather than an unfiltered list (a company to `/companies`, a contact to its company's contact list, a deal to its contact's deal list). On failure — including the `409` from `docs/specs/0012-delete.md` when active children block it — the backend's message is shown inline exactly as given, with no client-side wording or pre-checking of children.

UI framework (`docs/specs/0014-ui-framework.md`, `docs/adr/0006-styling.md`) restyles every existing screen with Tailwind CSS and DaisyUI, superseding ADR-0005's "plain CSS, no component library" choice now that six screens showed the exact repeated pattern that choice flagged as the condition for revisiting it. Purely visual: no route, field, or behavior changed, and every existing component test passes unmodified.

Containerization and security hardening (`docs/specs/0015-docker-and-security.md`, `docs/adr/0007-containerization-and-security.md`) gives `apps/api` and `apps/web` their own Dockerfiles and adds them to `compose.yaml` alongside the existing MySQL service, resolving ADR-0004's open question about how the two apps are deployed together: nginx reverse-proxies `/api/*` to `apps/api`, keeping the one-origin shape the dev Vite proxy already has. Both containers run as non-root users — `apps/web`'s nginx runs non-root end-to-end via `nginx/nginx-unprivileged`, not just its worker processes, unlike the official `nginx` image — and `db`/`api`/`web` are split across `backend`/`frontend` Docker networks so `web` cannot reach `db` at the network layer. `apps/api` adds `@fastify/helmet` for default security headers and `@fastify/rate-limit` scoped to `POST /auth/login` only (10 requests/minute per IP); no CSRF token was added, since the session cookie's existing `sameSite: "lax"` plus same-origin already closes that vector.

Visual polish (`docs/specs/0016-visual-polish.md`) follows up UI framework, turning the default DaisyUI look into a deliberate one: a single pinned `nord` theme replaces the implicit OS-preference light/dark switch, every screen's content sits in a card surface instead of bare on the page background, the Company/Contact/Deal/User lists render as tables instead of a `menu` component repurposed as a list, and the nav bar gains the app name and an active-section indicator. Purely visual, like spec-0014: no route, field, or behavior changed.

CI runs on every pull request against `main`: install with a frozen lockfile, generate the Prisma client, typecheck, lint, format check, test against a MySQL service container, build, and a secret scan with the same gitleaks version as the pre-commit hook. Dependabot alerts and security updates are enabled. Code scanning (CodeQL) is not: a private repository needs GitHub Advanced Security for it, which needs a paid plan; see `docs/adr/0003-ci-and-api-runtime.md`.

Branch protection on `main` is deferred for the same kind of reason: the GitHub REST API rejects it on a private repository on the Free plan (403, "Upgrade to GitHub Pro or make this repository public to enable this feature"). Until the repository is public or the plan changes, a pull request can be merged without CI passing, and `main` accepts force pushes; see `docs/adr/0003-ci-and-api-runtime.md`.

This covers the scope described at the top of this file: companies, contacts, and deals, with role-based access control, an audit trail, user management, and delete, plus all five screens of the frontend that sit in front of them (auth, companies, contacts, deals, and user management), now each with a delete button to match, styled with Tailwind CSS and DaisyUI and since refined into a consistent theme, layout, and spacing, with `apps/api` and `apps/web` both containerized and baseline security hardening in place. Two items remain deliberately open; see "Next" at the end of this file for both.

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
| `docs/specs/`                      | Feature specifications                                       |
| `docs/api/`                        | API contract (empty)                                         |
| `.github/pull_request_template.md` | Pull request checklist                                       |

## Next

Nothing below has a spec yet. These are the two items left deliberately open, each for a different reason:

- **`User` delete/deactivation.** Left out of `docs/specs/0012-delete.md` on purpose: unlike `Company`/`Contact`/`Deal`, a `User` is also the actor recorded on every past `AuditLogEntry`, so deleting one the same way would make that history's `actorId` unresolvable. This needs its own design pass — most likely a `deactivate` concept (losing access, kept resolvable in the audit trail) rather than the same soft delete used elsewhere — not a quick extension of the existing spec.
- **Branch protection and CodeQL on `main`.** Not a design gap, just a billing one: both are blocked by GitHub plan limits on a private repository (`docs/adr/0003-ci-and-api-runtime.md`). Revisit once the repository goes public or the plan changes; no further implementation work is needed in the meantime.

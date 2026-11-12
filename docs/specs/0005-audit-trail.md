# Spec: Audit trail — logging and reading sensitive actions

Depends on: `docs/specs/0001-auth.md` (session, `requireRole`, `request.currentUser`), `docs/specs/0002-companies.md`, `docs/specs/0003-contacts.md`, `docs/specs/0004-deals.md` (the three CRM entities whose create/update actions are logged here).

## Why this comes next

`README.md` promises "role-based access control and an audit trail for sensitive actions" and its Users table lists "Admin ... Reads the audit trail." With `Company`, `Contact`, and `Deal` now in place, this spec closes out the feature set `README.md` originally scoped, before any new CRM entity is added.

## Data model

```
AuditLogEntry
  id         string, generated
  actorId    string, required — references User.id; who performed the action
  action     "CREATE" | "UPDATE", required
  entityType "COMPANY" | "CONTACT" | "DEAL" | "USER", required
  entityId   string, required — id of the affected row
  createdAt  timestamp
```

- Write-once: no `updatedAt`, and no update or delete endpoint for entries in this or any future spec. An audit trail that could be edited after the fact defeats its purpose.
- `entityId` is not a foreign key: the table it refers to depends on `entityType`, and Prisma/MySQL can't express a FK that targets different tables conditionally. Referential integrity for it is not enforced at the database level.
- `action` and `entityType` are Prisma `enum`s, same convention as `Role` (`docs/specs/0001-auth.md`) and `DealStage` (`docs/specs/0004-deals.md`).
- v1 captures only who/what/when — not a before/after diff of changed fields. See Out of scope.

## What gets logged

Every successful call to `createCompanyForUser`, `updateCompanyForUser`, `createContactForUser`, `updateContactForUser`, `createDealForUser`, or `updateDealForUser` writes exactly one `AuditLogEntry`. `docs/specs/0006-user-management.md` later extends this list with `POST /users` and `PATCH /users/:id` (`entityType: "USER"`), following the same rules below:

- `actorId` is always `currentUser.id` — the person who made the request, not the affected record's `ownerId`. A Manager updating a Sales rep's company is logged under the Manager's id.
- Logged only on success. A use-case that returns `null` (unauthorized, or the company/contact it depends on isn't visible to the current user) writes no entry — there is no mutation to log.
- The business write and the audit write are two separate calls, not one database transaction — see Out of scope. If the audit write fails after a successful business write, the error propagates as a request failure (the existing default for an unhandled rejection in this codebase; there is no custom error-handling middleware), rather than silently leaving a gap in the trail unreported.

## Access control

| Role    | Access                                                                                         |
| ------- | ---------------------------------------------------------------------------------------------- |
| Admin   | Reads the audit trail (`README.md`'s Users table). `requireRole("ADMIN")` on `GET /audit-log`. |
| Manager | No access to this endpoint — `403`, same as any disallowed role.                               |
| Sales   | No access to this endpoint — `403`.                                                            |

This is the first spec where `ADMIN` is the role granted access rather than the one excluded — the inverse of `Company`/`Contact`/`Deal`.

## Endpoints

### `GET /audit-log`

- `requireRole("ADMIN")`.
- Optional `entityType` and `entityId` query parameters, usable together or separately, to narrow to one entity's full history (e.g. every logged change to one `Company` row). No actor filter in this version — see Out of scope.
- Ordered by `createdAt` descending (most recent first) — the one list endpoint in this codebase where an order is specified, since recency is the point of an audit log.
- No pagination — same known gap as `Company`/`Contact`/`Deal`'s list endpoints, recorded rather than silently skipped.
- `200` with an array of `AuditLogEntry`.

No `POST`/`PATCH`/`DELETE` on this resource: entries are never created or changed directly through the API; they're a side effect of the `Company`/`Contact`/`Deal` endpoints.

## Out of scope for this spec

- A before/after diff of changed fields. v1 only records that a change happened, by whom, and when — not what changed.
- Wrapping the business write and the audit write in one database transaction (see What gets logged).
- Filtering `GET /audit-log` by `actorId`, or by a date range.
- Pagination/sorting beyond the fixed `createdAt` descending order.
- Logging reads (`GET` requests) — only mutations are tracked.
- Logging login/logout. `docs/specs/0001-auth.md` deferred this to "the audit trail itself"; this spec's v1 covers only `Company`/`Contact`/`Deal` mutations. Extending `AuditLogEntry` to auth events is a future addition, not introduced here.
- A future `DELETE` endpoint for any entity. Add `"DELETE"` to the `action` enum when one exists.

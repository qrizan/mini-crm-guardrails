# Spec: Companies — create, list, read, update

Depends on: `docs/specs/0001-auth.md` (session, `requireRole`, `request.currentUser`).

## Why this comes next

`Company` is the first CRM entity. Contacts and deals both reference a company, so this spec establishes the ownership and access pattern (`ownerId`) that later specs reuse, without yet taking on contacts, deals, or the audit trail.

## Data model

```
Company
  id          string, generated
  name        string, required
  website     string, optional
  notes       string, optional
  ownerId     string, required — references User.id
  createdAt   timestamp
  updatedAt   timestamp
```

- `ownerId` is set to the creator's id on create and is not client-settable: the body may not pass `ownerId`, and no endpoint in this spec changes it. Reassigning ownership (e.g. a Manager moving a company to another Sales rep) is out of scope here.
- No `deletedAt` or soft-delete flag: delete isn't part of this spec (see Out of scope).

## Access control

Per `README.md`'s Users table:

| Role    | Access                                                                                                                                                                                               |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin   | Not a CRM-data role for this spec; Admin manages users, not companies. `requireRole` on these endpoints is `MANAGER`, `SALES` only — Admin gets `403`, same as any other disallowed role.            |
| Manager | Reads and writes every `Company`, regardless of `ownerId`.                                                                                                                                           |
| Sales   | Reads and writes only `Company` rows where `ownerId` is their own `User.id`. A request for another owner's company (by id) is `404`, not `403` — existence of another rep's company is not revealed. |

This is the first spec to need an ownership check beyond role, so the pattern is spelled out once: an explicit check at the top of each handler (or a small shared helper), reading `request.currentUser`, comparing against the fetched row's `ownerId` before returning or mutating it. Not a `preHandler`, because the id being checked only exists once the row is fetched.

## Endpoints

### `POST /companies`

Request body (JSON Schema):

```json
{
  "name": "string, required",
  "website": "string, optional",
  "notes": "string, optional"
}
```

- `requireRole("MANAGER", "SALES")`.
- `ownerId` is always `request.currentUser.id`; never read from the body.
- `201` with the created `Company`.

### `GET /companies`

- `requireRole("MANAGER", "SALES")`.
- Manager: all companies. Sales: only their own (`WHERE ownerId = currentUser.id`).
- No pagination, filtering, or sorting in this version — a known gap, recorded here rather than silently skipped, the same way ADR-0003 records SAST as deferred. Revisit once the list is large enough to matter.

### `GET /companies/:id`

- `requireRole("MANAGER", "SALES")`.
- Unknown id: `404`. Sales requesting another owner's company: `404` (see Access control).

### `PATCH /companies/:id`

Request body (JSON Schema, all optional, at least one required):

```json
{
  "name": "string, optional",
  "website": "string, optional",
  "notes": "string, optional"
}
```

- `requireRole("MANAGER", "SALES")`.
- Same ownership check as `GET /companies/:id`.
- `ownerId` is not an updatable field in this spec.
- `200` with the updated `Company`.

## Out of scope for this spec

- `DELETE /companies/:id`. Deferred out of v1; revisit once it's clear whether a delete should be soft (and feed the audit trail) or hard.
- Reassigning `ownerId` after creation.
- Contacts and deals, and any relation between them and `Company`.
- The audit trail (`README.md`'s "audit trail for sensitive actions"). Tracked as its own spec, covering every sensitive action across entities, not just `Company`.
- Pagination/filtering/sorting on `GET /companies` (noted above as a known gap).

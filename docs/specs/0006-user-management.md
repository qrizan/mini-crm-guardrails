# Spec: User management — Admin creates and manages users

Depends on: `docs/specs/0001-auth.md` (the `User` model, `role`, `requireRole`, `request.currentUser`), `docs/specs/0005-audit-trail.md` (extended here to cover `User`).

## Why this comes next

`docs/specs/0001-auth.md` explicitly deferred this: "This spec does not include a create-user endpoint; that belongs to a user-management spec, written separately." Until now, the only way to create a `User` at all is the one-time `db:seed-admin` script for the first `Admin`. This spec gives an `Admin` a normal way to grow the team beyond that.

## Access control

Every endpoint in this spec is `requireRole("ADMIN")`: `403` for Manager and Sales, `401` without a session — same inverted pattern as `GET /audit-log` (`docs/specs/0005-audit-trail.md`).

## Endpoints

### `POST /users`

Request body:

```json
{
  "email": "string, required",
  "password": "string, required",
  "role": "string, required"
}
```

`role` must be one of `ADMIN`, `MANAGER`, `SALES` (`User.role`, `docs/specs/0001-auth.md`).

- Creates a `User` with that email, role, and a scrypt-hashed password (`domain/password.ts`, same hashing as login).
- Email must be unique. If it's already taken, `409` — checked with a `findUserByEmail` lookup before creating, the same pattern `seedAdmin` already uses, not a database-level constraint violation caught after the fact (there is no Prisma-error-handling middleware in this codebase, and this stays consistent with that).
- An Admin can create another Admin. No limit on how many Admins exist.
- `201` with the created user's public shape: `{ "id", "email", "role" }`. `passwordHash` is never in the response.
- Writes an `AuditLogEntry` (`action: "CREATE"`, `entityType: "USER"`, `entityId`: the new user's id, `actorId`: the creating Admin).

### `GET /users`

- Returns every `User`, mapped to its public shape (`{ "id", "email", "role" }` — no `passwordHash`).
- No filter, no pagination — same known gap as the other list endpoints in this codebase.

### `GET /users/:id`

- Returns one `User` in its public shape, or `404` if the id doesn't exist.

### `PATCH /users/:id`

Request body:

```json
{ "role": "string, required" }
```

`role` must be one of `ADMIN`, `MANAGER`, `SALES`.

- Changes only `role`. Email and password are not editable through this endpoint — see Out of scope.
- `404` if the id doesn't exist.
- `400` if the target id is the current user's own id. An Admin cannot change their own role through this endpoint — the one guard rail against an Admin locking themselves (and, if they're the only one, everyone) out of user management. This is a deliberate business rule, not input validation, so it's checked in the application layer rather than the JSON Schema.
- `200` with the updated user's public shape.
- Writes an `AuditLogEntry` (`action: "UPDATE"`, `entityType: "USER"`, `entityId`: the target user's id, `actorId`: the current Admin). Logged only when the role actually changes the stored row, same "logged only on success" rule as `Company`/`Contact`/`Deal`.

No `DELETE`: see Out of scope.

## Audit trail

`docs/specs/0005-audit-trail.md`'s `AuditEntityType` enum gains a fourth value, `"USER"`. `POST /users` and `PATCH /users/:id` log the same way `Company`/`Contact`/`Deal` already do: metadata only (actor, action, entity type and id, timestamp), two separate non-transactional writes, logged only on success. `GET /audit-log` already supports filtering by `entityType`, so `?entityType=USER` works with no endpoint change.

## Out of scope for this spec

- Deactivating, suspending, or deleting a `User`. A `User` once created stays active indefinitely in this version; removing access from someone who leaves the team isn't possible yet. Recorded here the same way other deferred gaps are, not silently skipped.
- Admin-initiated password reset for another user. Combined with no self-service "forgot password" (`docs/specs/0001-auth.md`), a user who forgets their password has no way back in yet in this version.
- Changing a user's own email through this endpoint.
- Self-registration — still out of scope per `docs/specs/0001-auth.md`.
- Listing or filtering users by role.
- Pagination.

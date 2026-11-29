# Spec: Delete — Company, Contact, Deal

Depends on: `docs/specs/0002-companies.md`, `docs/specs/0003-contacts.md`, `docs/specs/0004-deals.md` (the three entities this spec adds delete to, and the ownership/visibility rules it reuses unchanged), `docs/specs/0005-audit-trail.md` (logs the new action; its Out of scope already anticipated this: "Add `DELETE` to the `action` enum when one exists").

## Why this comes next

`DELETE` was deliberately deferred on `Company`, `Contact`, and `Deal` in their own specs. It's the one CRUD operation missing from every CRM entity, and the gap is now closed the same way across all three rather than inventing a different delete story per entity. `User` is explicitly excluded — see Out of scope.

## Soft delete, not hard delete

Each entity gains a nullable `deletedAt` timestamp, the same shape as `Deal.closedAt` (`docs/specs/0004-deals.md`):

- `DELETE` sets `deletedAt` to the current time. It does not remove the row.
- A row with `deletedAt` set is treated as if it doesn't exist for every other endpoint: excluded from `GET /companies`, `GET /contacts`, `GET /deals` (and `GET /contacts?companyId=`, `GET /deals?contactId=`), and `GET /:id` on it returns `404`.
- No restore/undelete endpoint. Once deleted, the only trace is the audit log entry (see below) and the row itself, which stays in the database but is unreachable through the API.
- Hard delete (actually removing the row) is out of scope — see Out of scope. Soft delete keeps `AuditLogEntry.entityId` meaningful (it isn't a foreign key — `docs/specs/0005-audit-trail.md` — but a hard-deleted row would make every past audit entry about it unresolvable) and keeps a `Contact`'s or `Deal`'s foreign key (`companyId`, `contactId`) intact if a parent is ever inspected directly in the database.
- Calling `DELETE` on an already-deleted row behaves exactly like calling it on an id that doesn't exist: `404`. There's no special "already deleted" response — the row is already indistinguishable from not existing through this API.

## Blocking delete when active children exist

A delete is rejected with `409` if the entity still has children that aren't themselves deleted:

- `DELETE /companies/:id`: rejected if any `Contact` with `companyId` equal to this company has `deletedAt: null`.
- `DELETE /contacts/:id`: rejected if any `Deal` with `contactId` equal to this contact has `deletedAt: null`.
- `DELETE /deals/:id`: no children (`Deal` is a leaf), so this check doesn't apply.

No cascading delete. Deleting a `Company` never deletes its `Contact`s, and deleting a `Contact` never deletes its `Deal`s — the caller deletes children first, working from the leaves up. This matches the existing conservative stance in this codebase (no reassigning `ownerId`/`companyId`/`contactId` either): an action with a wide, implicit blast radius is refused rather than guessed at.

## Access control

Same role and ownership rule each entity already has — delete adds no new rule:

| Entity    | Role access (unchanged from its own spec)                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------ |
| `Company` | Manager: any company. Sales: only companies they own; another owner's company is `404` (`docs/specs/0002-companies.md`). |
| `Contact` | Manager: any contact. Sales: only contacts they own (`docs/specs/0003-contacts.md`).                                     |
| `Deal`    | Manager: any deal. Sales: only deals they own (`docs/specs/0004-deals.md`).                                              |

`requireRole("MANAGER", "SALES")` on all three, same as every other endpoint on these entities. `Admin` has no access here, same as everywhere else on `Company`/`Contact`/`Deal`.

## Endpoints

### `DELETE /companies/:id`

- `requireRole("MANAGER", "SALES")`.
- Not visible to the current user (unknown id, or a Sales rep's request for another rep's company): `404`.
- Has a non-deleted `Contact`: `409`.
- Otherwise: sets `deletedAt`, writes an `AuditLogEntry` (`action: "DELETE"`, `entityType: "COMPANY"`), responds `204` with no body.

### `DELETE /contacts/:id`

- `requireRole("MANAGER", "SALES")`.
- Not visible to the current user: `404`.
- Has a non-deleted `Deal`: `409`.
- Otherwise: sets `deletedAt`, writes an `AuditLogEntry` (`entityType: "CONTACT"`), responds `204`.

### `DELETE /deals/:id`

- `requireRole("MANAGER", "SALES")`.
- Not visible to the current user: `404`.
- Otherwise: sets `deletedAt`, writes an `AuditLogEntry` (`entityType: "DEAL"`), responds `204`.

All three follow the audit trail's existing rules unchanged (`docs/specs/0005-audit-trail.md`): `actorId` is always `currentUser.id`, logged only on success, and the business write and the audit write remain two separate, non-transactional calls.

## Data model changes

```
AuditAction: add "DELETE" to the existing "CREATE" | "UPDATE" enum.

Company.deletedAt   timestamp, optional — null means active.
Contact.deletedAt    timestamp, optional — null means active.
Deal.deletedAt       timestamp, optional — null means active.
```

Every existing read path for these three entities (`findById`, `listAll`, `listByOwner`, and the `companyId`/`contactId`-filtered list queries) is updated to filter `deletedAt: null`. This is a change to existing repository functions, not new ones.

## Out of scope for this spec

- Hard delete / permanently purging a row.
- Restoring (undeleting) a soft-deleted row.
- Deleting or deactivating a `User` — different concern (it would break audit log attribution for that user's past actions), left for its own future spec.
- Cascading delete of children.
- Any override (e.g. an Admin-only "force delete") that bypasses the active-children check.
- Showing soft-deleted rows anywhere, even read-only (e.g. no "show deleted" toggle on a list).
- A diff or reason recorded with the delete, beyond what the audit trail already captures (actor, action, entity, timestamp).

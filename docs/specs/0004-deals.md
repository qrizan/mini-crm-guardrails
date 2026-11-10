# Spec: Deals — create, list, read, update

Depends on: `docs/specs/0001-auth.md` (session, `requireRole`, `request.currentUser`), `docs/specs/0003-contacts.md` (the `Contact` entity and the `getContactForUser`/ownership pattern, reused here).

## Why this comes next

A `Deal` is made with a `Contact` — the next entity after `Contact`, closing out the three CRM entities named in `README.md` (companies, contacts, deals). This spec reuses the ownership pattern from `docs/specs/0002-companies.md` and `docs/specs/0003-contacts.md` rather than introducing a new one.

## Data model

```
Deal
  id          string, generated
  title       string, required
  value       decimal, required — monetary amount, one implicit currency (no multi-currency in this version)
  stage       "OPEN" | "WON" | "LOST", required, default "OPEN"
  contactId   string, required — references Contact.id
  ownerId     string, required — references User.id
  notes       string, optional
  closedAt    timestamp, optional — set automatically, see Stage transitions
  createdAt   timestamp
  updatedAt   timestamp
```

- Every `Deal` belongs to exactly one `Contact`. No standalone deals, and no direct `companyId` on `Deal`: the company is reached by joining through `Contact.companyId`. Keeping it derived avoids a second reference that could disagree with the contact's own company.
- `ownerId` works exactly like `Contact.ownerId`: set to the creator's id on create, never read from the request body, not reassignable in this spec. Not inherited from the `Contact`'s owner — a `Deal` has its own, independent owner.
- `stage` is a Prisma `enum` (`enum DealStage { OPEN WON LOST }`), same convention as `Role` (`docs/specs/0001-auth.md`). No multi-step pipeline in this version — see Out of scope.
- `value` is a Prisma `Decimal`, not a float: avoids floating-point rounding on a monetary amount. Precision/scale is decided when the migration is written, generous enough for typical deal sizes (e.g. `Decimal(12, 2)`).

### Stage transitions

`closedAt` is never client-settable; the server derives it from `stage` on every `PATCH /deals/:id` that changes `stage`:

- Moving to `"WON"` or `"LOST"` sets `closedAt` to the current time, unless the deal is already in that stage (no-op if `stage` doesn't actually change).
- Moving to `"OPEN"` (reopening a closed deal) clears `closedAt` back to `null`.
- No validation on which stage transitions are allowed (e.g. `WON` back to `LOST` directly) — any value is accepted. Revisit if the workflow needs stricter rules.

## Access control

Same shape as `docs/specs/0003-contacts.md`:

| Role    | Access                                                                                                                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin   | No access to this data; `requireRole` is `MANAGER`, `SALES` only, same as `Company`/`Contact`.                                                                                   |
| Manager | Reads and writes every `Deal`, regardless of `ownerId`.                                                                                                                          |
| Sales   | Reads and writes only `Deal` rows where `ownerId` is their own `User.id`. A request for another owner's deal (by id) is `404`, not `403`, same reasoning as `Company`/`Contact`. |

**Creating a deal also checks the `Contact`:** `contactId` must resolve to a `Contact` the current user can already see under `docs/specs/0003-contacts.md`'s access rule (which itself checks the `Contact`'s `Company`). If it doesn't — unknown id, or a Sales rep naming a contact they don't own — the request is `404`, not `403`. This reuses the existing `getContactForUser` application function; no new rule is introduced.

## Endpoints

### `POST /deals`

Request body (JSON Schema):

```json
{
  "title": "string, required",
  "value": "number, required",
  "contactId": "string, required",
  "stage": "string, optional, one of OPEN/WON/LOST, default OPEN",
  "notes": "string, optional"
}
```

- `requireRole("MANAGER", "SALES")`.
- `ownerId` is always `request.currentUser.id`; never read from the body.
- `contactId` must resolve to a contact visible to the current user (see Access control); otherwise `404`.
- If `stage` is given as `"WON"` or `"LOST"` on create, `closedAt` is set immediately (see Stage transitions).
- `201` with the created `Deal`.

### `GET /deals`

- `requireRole("MANAGER", "SALES")`.
- Manager: all deals. Sales: only their own (`WHERE ownerId = currentUser.id`).
- Optional `contactId` query parameter to filter to one contact's deals, still bounded by the same ownership rule. No pagination/sorting/stage filter — same known gap as `Company`/`Contact`, recorded rather than silently skipped.

### `GET /deals/:id`

- `requireRole("MANAGER", "SALES")`.
- Unknown id: `404`. Sales requesting another owner's deal: `404`.

### `PATCH /deals/:id`

Request body (JSON Schema, all optional, at least one required):

```json
{
  "title": "string, optional",
  "value": "number, optional",
  "stage": "string, optional, one of OPEN/WON/LOST",
  "notes": "string, optional"
}
```

- `requireRole("MANAGER", "SALES")`.
- Same ownership check as `GET /deals/:id`.
- `ownerId` and `contactId` are not updatable in this spec — moving a deal to a different contact, or reassigning its owner, is deferred (see Out of scope).
- `closedAt` is derived from `stage` per Stage transitions, never read from the body.
- `200` with the updated `Deal`.

## Out of scope for this spec

- `DELETE /deals/:id`. Deferred out of v1, same as `Company`/`Contact`.
- Changing a deal's `contactId` after creation, or reassigning `ownerId`.
- A multi-step pipeline beyond `OPEN`/`WON`/`LOST`, and validation of which stage transitions are allowed.
- Multi-currency `value`.
- Standalone deals with no `Contact`, and a direct `companyId` on `Deal`.
- The audit trail. Still tracked as its own spec.
- Pagination/filtering/sorting beyond the single `contactId` filter on `GET /deals`.
- Reporting/rollups (e.g. total pipeline value per company or per owner).

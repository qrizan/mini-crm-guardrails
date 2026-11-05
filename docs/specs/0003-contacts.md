# Spec: Contacts — create, list, read, update

Depends on: `docs/specs/0001-auth.md` (session, `requireRole`, `request.currentUser`), `docs/specs/0002-companies.md` (the `Company` entity and its ownership pattern, reused here).

## Why this comes next

A `Contact` is a person at a `Company` — the next entity after `Company`, and a prerequisite for `Deal` (a deal is made with a contact). This spec reuses the ownership pattern from `docs/specs/0002-companies.md` rather than introducing a new one.

## Data model

```
Contact
  id          string, generated
  name        string, required
  email       string, optional
  phone       string, optional
  title       string, optional — job title at the company
  notes       string, optional
  companyId   string, required — references Company.id
  ownerId     string, required — references User.id
  createdAt   timestamp
  updatedAt   timestamp
```

- Every `Contact` belongs to exactly one `Company`. No standalone contacts in this version (see Out of scope).
- `ownerId` works exactly like `Company.ownerId`: set to the creator's id on create, never read from the request body, not reassignable in this spec. It is **not** inherited from the parent `Company`'s owner — a `Contact` has its own, independent owner. Two sales reps can work with contacts at the same company, each only seeing the contacts they personally own.

## Access control

Same shape as `docs/specs/0002-companies.md`:

| Role    | Access                                                                                                                                                                       |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin   | No access to this data; `requireRole` is `MANAGER`, `SALES` only, same as `Company`.                                                                                         |
| Manager | Reads and writes every `Contact`, regardless of `ownerId`.                                                                                                                   |
| Sales   | Reads and writes only `Contact` rows where `ownerId` is their own `User.id`. A request for another owner's contact (by id) is `404`, not `403`, same reasoning as `Company`. |

**Creating a contact also checks the `Company`:** `companyId` must resolve to a `Company` the current user can already see under `docs/specs/0002-companies.md`'s access rule (a Manager can attach a contact to any company; a Sales rep only to a company they own). If it doesn't — unknown id, or a Sales rep naming a company they don't own — the request is `404` (the company "doesn't exist" from this user's point of view), not `403`. This reuses the existing `getCompanyForUser` application function; no new rule is introduced.

## Endpoints

### `POST /contacts`

Request body (JSON Schema):

```json
{
  "name": "string, required",
  "companyId": "string, required",
  "email": "string, optional",
  "phone": "string, optional",
  "title": "string, optional",
  "notes": "string, optional"
}
```

- `requireRole("MANAGER", "SALES")`.
- `ownerId` is always `request.currentUser.id`; never read from the body.
- `companyId` must resolve to a company visible to the current user (see Access control); otherwise `404`.
- `201` with the created `Contact`.

### `GET /contacts`

- `requireRole("MANAGER", "SALES")`.
- Manager: all contacts. Sales: only their own (`WHERE ownerId = currentUser.id`).
- Optional `companyId` query parameter to filter to one company's contacts, still bounded by the same ownership rule. No pagination/sorting — same known gap as `Company`, recorded rather than silently skipped.

### `GET /contacts/:id`

- `requireRole("MANAGER", "SALES")`.
- Unknown id: `404`. Sales requesting another owner's contact: `404`.

### `PATCH /contacts/:id`

Request body (JSON Schema, all optional, at least one required):

```json
{
  "name": "string, optional",
  "email": "string, optional",
  "phone": "string, optional",
  "title": "string, optional",
  "notes": "string, optional"
}
```

- `requireRole("MANAGER", "SALES")`.
- Same ownership check as `GET /contacts/:id`.
- `ownerId` and `companyId` are not updatable in this spec — moving a contact to a different company, or reassigning its owner, is deferred (see Out of scope).
- `200` with the updated `Contact`.

## Out of scope for this spec

- `DELETE /contacts/:id`. Deferred out of v1, same as `Company`.
- Changing a contact's `companyId` after creation, or reassigning `ownerId`.
- Standalone contacts with no `Company`.
- `Deal`, and any relation between it and `Contact`.
- The audit trail. Still tracked as its own spec.
- Pagination/filtering/sorting beyond the single `companyId` filter on `GET /contacts`.

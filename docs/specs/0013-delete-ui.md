# Spec: Delete UI — Company, Contact, Deal

Depends on: `docs/specs/0012-delete.md` (`DELETE /companies/:id`, `DELETE /contacts/:id`, `DELETE /deals/:id` — the exact contract this spec builds a UI for) and `docs/specs/0008-company-ui.md`/`0009-contact-ui.md`/`0010-deal-ui.md` (the detail pages this spec adds a "Delete" button to, and the pattern it reuses: no client-side role filtering, generic `403` error, "not found" on `404`).

## Why this comes next

Backend delete shipped with no frontend (`docs/specs/0012-delete.md`, Out of scope on the UI side wasn't listed there because the spec was backend-only). This closes that gap: a "Delete" button on each of the three CRM detail pages, next to the existing "Edit" button.

## Where the button appears, and what happens on click

Same shape on `CompanyDetailPage`, `ContactDetailPage`, `DealDetailPage`:

- A "Delete" button next to "Edit" in the read view (not shown while editing). No client-side role or ownership check hides it — same reasoning as the rest of this frontend: the backend already enforces who can delete what, and a user without access sees the `403`'s generic error message, same as any other action.
- Clicking it asks for confirmation with the browser's native `window.confirm` (no new dependency, consistent with "no new dependency without permission"). Canceling does nothing.
- On confirmation, calls `DELETE` on the entity. While the request is in flight, the button is disabled (same pattern as every form's submit button).
- On success (`204`), navigates away — see Where it navigates to below.
- On failure, shows the backend's error message inline via `role="alert"`, the same pattern `CompanyForm`/`ContactForm`/`DealForm` already use for `ApiError`. This covers both cases without telling them apart on the client:
  - `409` (the entity still has an active child — `docs/specs/0012-delete.md`, Blocking delete when active children exist): the backend's message ("company has active contacts" / "contact has active deals") is shown as-is. The UI does not pre-check for children or word the message itself.
  - Any other failure (e.g. a `404` that only shows up if the row was deleted from another tab/session since the page loaded).

## Where it navigates to

Not the same destination for all three, chosen so the user lands somewhere the deleted row's siblings are visible rather than on an unfiltered list:

| Page                | Navigates to on success                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `CompanyDetailPage` | `/companies` — a company has no parent to scope to.                                           |
| `ContactDetailPage` | `/contacts?companyId=<the deleted contact's companyId>` — back to its company's contact list. |
| `DealDetailPage`    | `/deals?contactId=<the deleted deal's contactId>` — back to its contact's deal list.          |

The id used for the query string comes from the already-loaded `Company`/`Contact`/`Deal`, not a fresh fetch.

## Data fetching

No new shared context or caching library, consistent with ADR-0005 and every prior UI spec. One new API client function:

```
apiDelete(path: string): Promise<void>
```

`DELETE` returns `204` with no body, unlike every existing verb (`apiGet`/`apiPost`/`apiPatch`) which all expect JSON back. Added to `apps/web/src/api/client.ts` alongside them.

## Out of scope for this spec

- Any delete affordance on the list pages (`CompanyListPage`/`ContactListPage`/`DealListPage`) — delete only from the detail page, matching where "Edit" already lives.
- Deleting or deactivating a `User` — still excluded, same as `docs/specs/0012-delete.md`.
- A custom confirmation dialog/modal in place of `window.confirm`.
- Distinguishing the `409` case from other failures in the UI — the backend's message is shown verbatim either way.
- Undo, or any "soft-deleted" state visible anywhere in the UI.
- Optimistic UI updates.

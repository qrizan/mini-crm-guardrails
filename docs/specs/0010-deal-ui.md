# Spec: Deal UI — list, detail, create, edit

Depends on: `docs/specs/0009-contact-ui.md` (the pattern this spec reuses: list/detail/create/edit over the Auth UI shell, shared form component, no client-side role filtering, `companyId`-style query-string sourcing) and `docs/specs/0004-deals.md` (`POST /deals`, `GET /deals`, `GET /deals/:id`, `PATCH /deals/:id` — the exact contract this spec builds a UI for).

## Why this comes next

`Deal` is the third and last CRM entity on the backend, after `Company` and `Contact`, and by the same order the third and last CRM screen on the frontend. It reuses the Contact UI's pattern rather than inventing a new one, with two additions: every deal belongs to exactly one contact, so creating a deal needs a `contactId` from somewhere; and a deal has a `stage` and a derived `closedAt` that the Contact form has no equivalent of.

## Role and ownership handling

Same approach as `docs/specs/0009-contact-ui.md`: the backend decides who can see what, and the UI renders exactly what it's given.

- No client-side role check hides the "Deals" link. An Admin who follows it sees the `403` rendered as a generic error message, same as Company and Contact.
- `GET /deals` already returns only what the current user may see; the list page does not filter further.
- A `404` on `GET /deals/:id` (unknown id, or a Sales rep's request for another rep's deal) is rendered as "Deal not found," same reasoning as Company and Contact.
- Creating a deal for a contact the current user can't see is also a `404` (`docs/specs/0004-deals.md`'s `contactId` check), rendered the same generic way as any other failure — the UI does not pre-validate `contactId` against anything.

## Where `contactId` comes from

`contactId` is required to create a deal, and this version has no standalone contact picker (searching or listing contacts inside the deal form is out of scope — see below). Instead:

- `ContactDetailPage` (`docs/specs/0009-contact-ui.md`) gains a "Deals" link to `/deals?contactId=<id>` and a "New deal" link to `/deals/new?contactId=<id>`.
- `DealNewPage` reads `contactId` from the query string. It is required to reach this page usefully: if it's missing, the page shows an inline error ("Missing contact.") instead of a form, rather than guessing or offering a picker.
- The page fetches that contact (`GET /contacts/:id`) to show its name as context above the form ("New deal for Jane Doe"). If that fetch fails (e.g. the id is a 404 for this user), the page shows that failure instead of the form — the same `404`-hides-existence behavior already established for companies and contacts.
- `contactId` is sent in the `POST /deals` body alongside the form fields; it is never an editable field in the form itself.

## Pages and routes

All under the existing protected route group (`RequireAuth`):

| Route        | Page             | Purpose                                                                                                                                                                                      |
| ------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/deals`     | `DealListPage`   | List every deal visible to the current user. Honors an optional `contactId` query parameter, passed straight through to `GET /deals`, to scope the list to one contact's deals.              |
| `/deals/new` | `DealNewPage`    | Create form. Requires `contactId` in the query string (see above). On success, navigates to the new deal's detail page.                                                                      |
| `/deals/:id` | `DealDetailPage` | Shows the deal's fields. Has an "Edit" action that switches to an editable form in place, same as `ContactDetailPage`. `contactId` and `closedAt` are shown as read-only text, not editable. |

The signed-in shell (`RequireAuth`) gains a "Deals" link alongside the existing "Companies" and "Contacts" links, pointing to `/deals` with no filter — consistent with how "Companies" and "Contacts" link to their unfiltered lists.

## Deal form

One form, used by both `DealNewPage` and `DealDetailPage`'s edit mode:

- Fields: `title` (required, text), `value` (required, number), `stage` (required, select: `OPEN`/`WON`/`LOST`, defaults to `OPEN` on create), `notes` (optional, text).
- `contactId` and `ownerId` are never form fields — `contactId` comes from the query string on create and is fixed afterward; `ownerId` is backend-assigned, same as `Company`/`Contact`.
- `closedAt` is never a form field. It is backend-derived from `stage` (`docs/specs/0004-deals.md`'s Stage transitions) and shown read-only on the detail page, outside the form.
- Client-side validation limited to "`title` is non-empty" and "`value` is a valid number," same spirit as `Company`/`Contact`'s "`name` is non-empty."
- Submit button disabled while the request is in flight.
- On failure, one inline error message via `ApiError`, same pattern as `ContactForm`.

## Data fetching

No new shared context or caching library, consistent with ADR-0005 and `docs/specs/0009-contact-ui.md`:

- `DealListPage`: `GET /deals`, or `GET /deals?contactId=<id>` when the query string carries one, once on mount.
- `DealDetailPage`: `GET /deals/:id` once on mount; the `PATCH` response's body is used to update the displayed values directly, no re-fetch.
- `DealNewPage`: `GET /contacts/:id` once on mount (to show the contact's name); `POST /deals` on submit.

No new API client verb is needed — `apiGet`, `apiPost`, and `apiPatch` (added in `docs/specs/0008-company-ui.md`) cover every call this spec makes.

## Out of scope for this spec

- A contact picker/search inside the deal form — `contactId` only ever arrives via the query string from a contact's detail page.
- Standalone `/deals/new` with no `contactId` at all.
- Delete, reassigning `ownerId`/`contactId`, pagination, filtering beyond `contactId`, or sorting — the backend doesn't support any of these (`docs/specs/0004-deals.md`).
- Validating which `stage` transitions are allowed — the backend accepts any value (`docs/specs/0004-deals.md`'s Stage transitions), so the form does too.
- Multi-currency `value`, or any formatting beyond a plain number input.
- Reporting/rollups (e.g. total pipeline value per company or per owner).
- Centralized role-based route guarding — same reasoning as `docs/specs/0008-company-ui.md`.
- Optimistic UI updates.

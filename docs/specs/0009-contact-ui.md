# Spec: Contact UI — list, detail, create, edit

Depends on: `docs/specs/0008-company-ui.md` (the pattern this spec reuses: list/detail/create/edit over the Auth UI shell, shared form component, no client-side role filtering) and `docs/specs/0003-contacts.md` (`POST /contacts`, `GET /contacts`, `GET /contacts/:id`, `PATCH /contacts/:id` — the exact contract this spec builds a UI for).

## Why this comes next

`Contact` is the second CRM entity on the backend, after `Company`, and by the same order the second CRM screen on the frontend. It reuses the Company UI's pattern rather than inventing a new one, with one addition: every contact belongs to exactly one company, so creating a contact needs a `companyId` from somewhere.

## Role and ownership handling

Same approach as `docs/specs/0008-company-ui.md`: the backend decides who can see what, and the UI renders exactly what it's given.

- No client-side role check hides the "Contacts" link. An Admin who follows it sees the `403` rendered as a generic error message, same as Company.
- `GET /contacts` already returns only what the current user may see; the list page does not filter further.
- A `404` on `GET /contacts/:id` (unknown id, or a Sales rep's request for another rep's contact) is rendered as "Contact not found," same reasoning as Company.
- Creating a contact for a company the current user can't see is also a `404` (`docs/specs/0003-contacts.md`'s `companyId` check), rendered the same generic way as any other failure — the UI does not pre-validate `companyId` against anything.

## Where `companyId` comes from

`companyId` is required to create a contact, and this version has no standalone company picker (searching or listing companies inside the contact form is out of scope — see below). Instead:

- `CompanyDetailPage` (`docs/specs/0008-company-ui.md`) gains a "Contacts" link to `/contacts?companyId=<id>` and a "New contact" link to `/contacts/new?companyId=<id>`.
- `ContactNewPage` reads `companyId` from the query string. It is required to reach this page usefully: if it's missing, the page shows an inline error ("Missing company.") instead of a form, rather than guessing or offering a picker.
- The page fetches that company (`GET /companies/:id`) to show its name as context above the form ("New contact for Acme"). If that fetch fails (e.g. the id is a 404 for this user), the page shows that failure instead of the form — the same `404`-hides-existence behavior already established for companies.
- `companyId` is sent in the `POST /contacts` body alongside the form fields; it is never an editable field in the form itself.

## Pages and routes

All under the existing protected route group (`RequireAuth`):

| Route           | Page                | Purpose                                                                                                                                                                                                                                   |
| --------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/contacts`     | `ContactListPage`   | List every contact visible to the current user. Honors an optional `companyId` query parameter, passed straight through to `GET /contacts`, to scope the list to one company's contacts.                                                  |
| `/contacts/new` | `ContactNewPage`    | Create form. Requires `companyId` in the query string (see above). On success, navigates to the new contact's detail page.                                                                                                                |
| `/contacts/:id` | `ContactDetailPage` | Shows the contact's fields. Has an "Edit" action that switches to an editable form in place, same as `CompanyDetailPage`. `companyId` is shown as read-only text, not editable (`docs/specs/0003-contacts.md` doesn't allow changing it). |

The signed-in shell (`RequireAuth`) gains a "Contacts" link alongside the existing "Companies" link, pointing to `/contacts` with no filter — consistent with how "Companies" links to the unfiltered list.

## Contact form

One form, used by both `ContactNewPage` and `ContactDetailPage`'s edit mode:

- Fields: `name` (required, text), `email` (optional, text), `phone` (optional, text), `title` (optional, text), `notes` (optional, text).
- `companyId` and `ownerId` are never form fields — `companyId` comes from the query string on create and is fixed afterward; `ownerId` is backend-assigned, same as `Company`.
- Client-side validation limited to "`name` is non-empty," same as `Company`.
- Submit button disabled while the request is in flight.
- On failure, one inline error message via `ApiError`, same pattern as `CompanyForm`.

## Data fetching

No new shared context or caching library, consistent with ADR-0005 and `docs/specs/0008-company-ui.md`:

- `ContactListPage`: `GET /contacts`, or `GET /contacts?companyId=<id>` when the query string carries one, once on mount.
- `ContactDetailPage`: `GET /contacts/:id` once on mount; the `PATCH` response's body is used to update the displayed values directly, no re-fetch.
- `ContactNewPage`: `GET /companies/:id` once on mount (to show the company name); `POST /contacts` on submit.

No new API client verb is needed — `apiGet`, `apiPost`, and `apiPatch` (added in `docs/specs/0008-company-ui.md`) cover every call this spec makes.

## Out of scope for this spec

- `Deal` screens — next spec, same order as the backend.
- A company picker/search inside the contact form — `companyId` only ever arrives via the query string from a company's detail page.
- Standalone `/contacts/new` with no `companyId` at all.
- Delete, reassigning `ownerId`/`companyId`, pagination, filtering beyond `companyId`, or sorting — the backend doesn't support any of these (`docs/specs/0003-contacts.md`).
- Centralized role-based route guarding — same reasoning as `docs/specs/0008-company-ui.md`.
- Optimistic UI updates.

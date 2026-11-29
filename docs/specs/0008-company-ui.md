# Spec: Company UI — list, detail, create, edit

Depends on: `docs/specs/0007-auth-ui.md` (`CurrentUser` context, route guards, the API client) and `docs/specs/0002-companies.md` (`POST /companies`, `GET /companies`, `GET /companies/:id`, `PATCH /companies/:id` — the exact contract this spec builds a UI for).

## Why this comes next

`Company` is the first CRM entity on the backend (`docs/specs/0002-companies.md`) and, by the same order, the first CRM screen on the frontend. It establishes how a list screen, a detail screen, and a create/edit form fit together under the Auth UI shell — a pattern `Contact` and `Deal` will reuse.

## Role and ownership handling

The backend already decides who can see what: `requireRole("MANAGER", "SALES")` on every endpoint, and Sales is further limited to companies they own (404 for anyone else's). This spec does not duplicate that logic in the UI:

- No client-side role check hides or shows the "Companies" link. An Admin who follows it sees whatever the API returns (`403`), rendered as a generic error message, the same as any other request failure.
- `GET /companies` already returns only what the current user may see (all companies for Manager, own companies for Sales), so the list page renders exactly what it's given — no client-side filtering.
- A `404` on `GET /companies/:id` (unknown id, or a Sales rep's request for another rep's company) is rendered as "Company not found," not distinguished from a truly nonexistent id — matching the backend's intent not to reveal which case it is.

## Pages and routes

All under the existing protected route group (`RequireAuth`, from `docs/specs/0007-auth-ui.md`):

| Route            | Page                | Purpose                                                                                                                                                                                                           |
| ---------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/companies`     | `CompanyListPage`   | List every company visible to the current user, with a link to each and a link to create one.                                                                                                                     |
| `/companies/new` | `CompanyNewPage`    | Create form. On success, navigates to the new company's detail page.                                                                                                                                              |
| `/companies/:id` | `CompanyDetailPage` | Shows the company's fields. Has an "Edit" action that switches the same fields to an editable form in place (no separate `/edit` route). On save, `PATCH`es and returns to the read view with the updated values. |

The signed-in shell (`RequireAuth`) gains a "Companies" link alongside the existing email/role display and logout button, since there's now somewhere to navigate to (`docs/specs/0007-auth-ui.md` deferred this until a first CRM screen existed).

## Company form

One form, used by both `CompanyNewPage` and `CompanyDetailPage`'s edit mode:

- Fields: `name` (required, text), `website` (optional, text), `notes` (optional, text).
- `ownerId` is never shown or submitted — the backend sets it (create) or rejects it as not updatable (edit).
- Client-side validation limited to "`name` is non-empty" — matching the Auth UI's "backend is the source of truth" approach; the backend's own JSON Schema validation (`docs/specs/0002-companies.md`) is the real check.
- On submit, the button is disabled while the request is in flight.
- On failure, one inline error message using the API client's error message (`ApiError`/`messageFor`), the same pattern as the login form.

## Data fetching

No new shared context or caching library (ADR-0005 still applies: a company list or a single company is ordinary per-page server data, not session state like `CurrentUser`). Each page fetches what it needs directly through the existing API client (`apiGet`/`apiPost`) on mount:

- `CompanyListPage`: `GET /companies` once on mount.
- `CompanyDetailPage`: `GET /companies/:id` once on mount (`:id` from the route params); re-fetches are not needed after a successful edit, since the `PATCH` response already returns the updated company.
- `CompanyNewPage`: no fetch on mount; `POST /companies` on submit.

The API client gains a fourth verb function, `apiPatch`, alongside the existing `apiGet`/`apiPost`, since `PATCH /companies/:id` is the first `PATCH` call the frontend makes.

Each page shows a minimal loading state while its fetch is in flight (consistent with the "loading" state already used by `RequireAuth`/`RequireGuest`), and a minimal error state if the fetch fails for a reason other than 404 (e.g. network error) on the detail page.

## Out of scope for this spec

- `Contact` and `Deal` screens — later specs, same order as the backend.
- Delete — the backend has no `DELETE /companies/:id` yet (`docs/specs/0002-companies.md`).
- Reassigning `ownerId`, pagination, filtering, or sorting — the backend doesn't support any of these yet either.
- Centralized role-based route guarding — still not worth it for one role-gated screen; revisit if this pattern repeats enough to matter.
- Optimistic UI updates — every mutation waits for the API response before updating what's shown.

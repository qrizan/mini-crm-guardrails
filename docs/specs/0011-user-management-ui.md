# Spec: User management UI — list, detail, create, edit role

Depends on: `docs/specs/0009-contact-ui.md` and `docs/specs/0010-deal-ui.md` (the pattern this spec reuses: no client-side role filtering, generic error on `403`, "not found" on `404`) and `docs/specs/0006-user-management.md` (`POST /users`, `GET /users`, `GET /users/:id`, `PATCH /users/:id` — the exact contract this spec builds a UI for).

## Why this comes next

User management is Admin-only and, until now, only reachable through `curl`/the API directly. This is the fourth and last screen of `apps/web`, closing out the scope described at the top of the README.

## Role and ownership handling

Same approach as spec-0009/0010: no client-side role check. The "Users" link is always visible in the signed-in shell, the same as "Companies"/"Contacts"/"Deals". A Manager or Sales rep who navigates to `/users` sees whatever the API's `403` renders as — the same generic error Company/Contact/Deal UI already show for a forbidden request. `GET /users/:id` for an unknown id renders as "User not found."

## Pages and routes

| Route        | Component        | Purpose                                                 |
| ------------ | ---------------- | ------------------------------------------------------- |
| `/users`     | `UserListPage`   | Every user: email and role, linking to its detail page. |
| `/users/new` | `UserNewPage`    | Create a user: email, password, role.                   |
| `/users/:id` | `UserDetailPage` | One user's email and role, with role edited in place.   |

The signed-in shell (`RequireAuth`) gains a "Users" link to `/users`, alongside "Companies"/"Contacts"/"Deals".

## Create and edit are not the same form

Unlike Company/Contact/Deal UI, create and edit do not share one form component. `POST /users` takes `email`, `password`, and `role`; `PATCH /users/:id` takes only `role` — email and password are not editable through this UI (`docs/specs/0006-user-management.md`). So:

- `UserNewPage` has its own form: `email` (required, text), `password` (required, text), `role` (required, select: `ADMIN` / `MANAGER` / `SALES`). Client validation: `email` and `password` both non-empty.
- `UserDetailPage`'s edit mode is just a `role` select plus Save/Cancel — no email or password field, and no shared `UserForm` component.

## The "can't change your own role" guard rail

`PATCH /users/:id` returns `400` when the target id is the current Admin's own id (`docs/specs/0006-user-management.md`). `UserDetailPage` knows the signed-in user's id from `useCurrentUser()`, so when `user.id === currentUser.id` — i.e. viewing your own user — the "Edit" button is not rendered at all, instead of letting the Admin open the form and hit a `400` on save. This mirrors how `closedAt` on Deal UI is shown read-only with no form field for a backend-derived value; here the constraint is "you can see your own role but never change it through this screen," known entirely from data already on hand (no new API call).

## Data fetching

- `UserListPage`: `GET /users` on mount. No query-string filter — `GET /users` itself has none (unlike `GET /contacts`/`GET /deals`).
- `UserDetailPage`: `GET /users/:id` on mount; `PATCH /users/:id` response replaces local state directly, same as Company/Contact/Deal UI.
- `UserNewPage`: `POST /users`, then navigate to `/users/:id` for the created user.

No new API client verb needed; `apiGet`/`apiPost`/`apiPatch` (spec-0008) cover every call this spec makes.

## Out of scope for this spec

- Deactivating, suspending, or deleting a user (no such endpoint — spec-0006).
- Resetting another user's password, or changing a user's own email (no such endpoint).
- Filtering or sorting the user list, pagination.
- Any role-based hiding of the "Users" nav link or route (matches the no-client-filtering precedent).

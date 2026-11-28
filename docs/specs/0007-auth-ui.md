# Spec: Auth UI — login, session check, route guard, and logout

Depends on: `docs/adr/0005-frontend-architecture.md` (`react-router`, the `fetch`-based API client, Testing Library) and `docs/specs/0001-auth.md` (`POST /auth/login`, `POST /auth/logout`, `GET /auth/me` — the exact contract this spec builds a UI for).

## Why this comes first

Every CRM screen needs to know who's signed in before it can decide what to show or allow, the same reason `docs/specs/0001-auth.md` came first on the backend. This spec ships no CRM data; it's the shared shell every later screen renders inside.

## Current-user state

One `CurrentUser` React context, populated by calling `GET /auth/me` once when the app mounts, holds `{ id, email, role } | null` plus a `status` of `"loading" | "ready"`. Every screen reads it from context instead of calling `GET /auth/me` itself. This is the one piece of shared state ADR-0005 allows outside of per-screen local state — it's this app's own session, not a general server-data cache, so it doesn't call for TanStack Query.

Login (`POST /auth/login`) and logout (`POST /auth/logout`) both update this same context on success, instead of forcing a re-fetch of `GET /auth/me`: login's `200` response body is already `{ id, email, role }` (per `docs/specs/0001-auth.md`), and logout always clears it to `null`.

## Routing and guarding

Two route groups, using `react-router`:

- **Public**: `/login`. Visiting it while already signed in redirects to `/` instead of showing the form again.
- **Protected**: everything else, starting with `/` (a placeholder landing page until the first CRM screen exists). Visiting one while `status` is `"loading"` renders a minimal loading state, not the page or a redirect — guarding against the flash of a login redirect on every page load while `GET /auth/me` is still in flight. Once `status` is `"ready"` and there's no current user, redirect to `/login`.

No role-based route restriction yet. Every signed-in role can reach `/`; which role can reach which screen is decided when that screen's spec is written, the same as the backend checks role per-endpoint rather than centrally.

## Login screen (`/login`)

A form with `email` and `password` fields and a submit button. On submit:

- Calls the API client's login function. While the request is in flight, disable the submit button; no separate spinner component yet.
- On success, the context updates and the user is redirected to `/` (or back to wherever they were trying to go, if that's easy to carry through `react-router`'s navigation state — not required for this first version if it adds complexity).
- On failure (`401`), show one generic inline error message below the form ("Invalid email or password"), matching the backend's single generic message from `docs/specs/0001-auth.md`. The UI does not attempt to distinguish unknown email from wrong password — the backend already deliberately doesn't either.
- No client-side password strength or format validation beyond "both fields non-empty" — the backend is the source of truth for what's a valid login.

## Logout

A logout action (a button, placed in a minimal top-level shell wrapping the protected routes — not a full nav yet, since there's nothing to navigate to until the first CRM screen exists) that calls the API client's logout function, then clears the context to `null` and redirects to `/login`, regardless of whether the API call succeeded (`docs/specs/0001-auth.md`: logout is `200` whether or not a session existed).

## API client

One module, per ADR-0005: a small `fetch` wrapper used by login, logout, and the session check (and by every later screen's API calls). Base path `/api` (matches the Vite dev-server proxy from ADR-0004), `credentials: "include"` on every call, request/response bodies are JSON. A non-2xx response is turned into a typed error the caller can read a message from, rather than every call site re-parsing `response.ok` and the body separately.

## Out of scope for this spec

- Any CRM screen (`Company`, `Contact`, `Deal`, `User`) — later specs, same order as the backend.
- "Stay signed in" across browser restarts — the session cookie has no `maxAge` (ADR-0004); the UI doesn't work around that.
- Self-registration, password reset, or multi-factor — the backend has none of these either.
- Role-specific navigation or layout — nothing to navigate to yet.
- Centralized role-based route guarding — revisit once there's more than one protected screen to show the pattern is worth it.

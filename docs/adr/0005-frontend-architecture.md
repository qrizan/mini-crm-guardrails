# ADR-0005: Frontend architecture: routing, server state, and testing

Status: Proposed

## Context

`apps/web` is still the skeleton from ADR-0001: React 19.3.0, Vite, and a placeholder page. The API now has authentication and four Admin/Manager/Sales-aware resources (`Company`, `Contact`, `Deal`, `User`) plus an audit trail, and is ready to be driven by a real UI. Building that UI needs choices ADR-0001 left open: how screens navigate, how they call the API and hold server data, how they're styled, and how they're tested. None of these exist in the repository yet.

The same selection criteria as ADR-0001 apply, in the same order: supported release, compatibility with the rest of the stack, wide use and maturity, and the fewest moving parts.

Versions and peer dependency ranges below were read from the npm registry on 2026-11-28.

## Options considered

| Category          | Chosen                                                                                                                                              | Also considered                                            | Why not                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routing           | `react-router` 8.5.3                                                                                                                                | TanStack Router, a hand-rolled switch on `window.location` | `react-router` is the de facto standard for React routing, maintained by the Remix/React Router team. TanStack Router is newer, smaller adoption, and brings type-safe route params and loaders this app does not need yet. Hand-rolling navigation and route guards is exactly the already-solved problem ADR-0001's "mature, widely used" criterion rules out, the same reasoning ADR-0004 used for session signing. |
| Server state      | Plain `fetch`, wrapped in a small typed client and `useState`/`useEffect`-based hooks per screen                                                    | TanStack Query                                             | Four resources with simple list/detail/create/update calls and no cross-screen cache-sharing requirement yet. TanStack Query solves caching, retries, and invalidation this app does not need yet; adding it now is a dependency without a problem. Revisit if screens start hand-rolling the same caching logic TanStack Query would give for free.                                                                   |
| Component testing | `@testing-library/react` 16.3.3 + `jsdom` 31.0.1 (Vitest `environment`) + `@testing-library/user-event` 14.6.13 + `@testing-library/jest-dom` 8.0.0 | Playwright                                                 | Testing Library runs in the existing Vitest process already used by `apps/api`, against the DOM a component renders, matching this repo's "one runner for frontend and backend" choice from ADR-0001. Playwright drives a real browser end-to-end; heavier, slower, and not needed before any UI exists to click through. Revisit for true end-to-end coverage once there's more than one screen to click across.      |
| Styling           | Plain CSS (Vite's built-in CSS Modules support), no component library                                                                               | Tailwind CSS, MUI, Chakra UI                               | The product is an internal tool behind a login, the same framing ADR-0001 used to rule out Next.js: no design-system brief, and a component library or utility framework is a large, opinionated dependency this app has not earned yet. CSS Modules need no new dependency; Vite supports them natively.                                                                                                              |

`react-router@8.5.3` requires `react`/`react-dom` `>=19.2.7`; `apps/web` already pins `19.3.0`. `@testing-library/react@16.3.3` declares `react`/`react-dom` `^18.0.0 || ^19.0.0`. `@testing-library/jest-dom@8.0.0` declares `vitest` `>=5 <6`, matching the `5.0.1` already pinned.

## Decision

Add to `apps/web`:

- `react-router` as a runtime dependency.
- `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, and `jsdom` as dev dependencies, with Vitest configured to use the `jsdom` environment for this package only (`apps/api` stays on Vitest's default `node` environment; it has no DOM).

No server-state library is added. API calls go through one small `fetch`-based client module so every call shares the same base URL, `credentials: "include"`, and JSON parsing; each screen holds the result in local component state. This is a thin wrapper, not a new dependency.

Route guarding (redirect to `/login` when `GET /auth/me` has no session) and the screen-by-screen breakdown are a spec, not this ADR, the same split ADR-0004 drew between the session mechanism and `docs/specs/0001-auth.md`.

## Consequences

- `apps/web`'s Vitest config now differs from `apps/api`'s (`jsdom` vs `node` environment), which is new: until now both packages ran Vitest with no environment override.
- Every future screen is responsible for its own loading/error state and re-fetching; there is no shared cache, so two screens showing the same data each fetch it independently. Acceptable for four resources; revisit (TanStack Query) if that duplication becomes real code, not hypothetical.
- Routing, auth guarding, and screen structure still need to be designed; this ADR only clears the tooling choice out of the way.
- Styling has no shared design tokens or component kit yet. Revisit once enough screens exist to show repeated patterns worth extracting.

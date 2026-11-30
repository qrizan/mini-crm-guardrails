# Spec: Visual polish — theme, content surfaces, and spacing

Depends on: `docs/adr/0006-styling.md` (the tooling this builds on) and `docs/specs/0014-ui-framework.md` (the first DaisyUI rollout this refines). Touches the same screens as `0007-auth-ui.md`, `0008-company-ui.md`, `0009-contact-ui.md`, `0010-deal-ui.md`, `0011-user-management-ui.md`, `0013-delete-ui.md`.

## Why this comes next

ADR-0006 adopted DaisyUI's default theme as-is and explicitly deferred a deliberate look: "adopting a custom brand theme is a separate decision for whenever this product has a design brief to build one from." Spec-0014 then rolled out DaisyUI's default component classes screen by screen.

With every screen now using those classes, a review of the running app found the result still reads as unstyled scaffolding, not a finished product:

- No `data-theme` is set anywhere, so DaisyUI silently picks between its bundled `light` and `dark` themes based on the browser's OS-level color-scheme preference — an accident of whoever's browser is open, not a decision. The bundled `dark` theme's saturated accent colors (e.g. the `alert-error` banner) read as harsh rather than calm.
- Every page (`CompanyListPage`, `UserDetailPage`, the `Forbidden`/not-found/loading states, etc.) places its content directly on the `base-200` page background with no card or panel to contain it. On any screen wider than the content's `max-w-4xl`/`max-w-md`, this leaves large, visually unbalanced empty margins instead of a clear content area.
- Spacing is ad hoc: `gap-4`, `p-4`, `p-6`, `mr-4` are mixed per screen with no shared scale, so padding and spacing feel arbitrary from one screen to the next.
- Every list screen (`CompanyListPage`, `ContactListPage`, `DealListPage`, `UserListPage`) uses DaisyUI's `menu` component — built for navigation/dropdowns — repurposed as a data list, rather than a `table`, which is the natural fit for rows of CRM records.
- `RequireAuth`'s nav bar has no indication of which section is currently active and cramped `px-4` padding only.

This spec is the design brief ADR-0006 deferred: a concrete, uniform visual treatment applied to every existing screen. Like spec-0014, it changes appearance only — no new route, field, or behavior.

## What changes

1. **One fixed theme.** Set an explicit `data-theme` on `<html>` in `apps/web/index.html`, replacing today's implicit OS-preference switch between DaisyUI's bundled `light`/`dark` themes. The app renders identically regardless of the viewer's system setting. The exact built-in DaisyUI theme (a calm, lower-saturation palette — no custom/hand-authored colors, still a theme DaisyUI ships) is picked by comparing 1–2 candidates directly in the browser during implementation, not decided from memory, and confirmed with a screenshot before the PR.

2. **A content surface on every screen.** Each route's main content (list, detail view, form, loading/error/not-found state) is wrapped in a `card bg-base-100` panel instead of sitting bare on `base-200`. Applies uniformly to every `*ListPage`, `*DetailPage`, `*NewPage`, and the `LoginPage`'s existing card (which already does this and is the reference point).

3. **A fixed spacing scale**, used the same way on every form and page:
   - `gap-1` between a `label`'s text and its input.
   - `gap-4` between fields in a form, and between a page's header row and its content.
   - `gap-8` (or a `divider`) between distinct sections on the same page (e.g. a company's details and its "Contacts" links on `CompanyDetailPage`).
     This replaces the current mix of `gap-4`/`p-4`/`p-6`/`mr-4` chosen per screen.

4. **Lists become tables.** `CompanyListPage`, `ContactListPage`, `DealListPage`, and `UserListPage` replace their `ul.menu` with a DaisyUI `table table-zebra` inside the new card surface, one column per field already shown today (e.g. Users: Email, Role) plus the existing "New …" action — no new columns or data.

5. **A clearer nav bar.** `RequireAuth`'s header gets:
   - The app name ("Mini CRM") as a fixed label on the left, before the section links.
   - An active-link indication for whichever section (`/companies`, `/contacts`, `/deals`, `/users`) matches the current route, using `react-router`'s `NavLink` instead of `Link`.
   - Consistent horizontal padding and spacing in the user/logout cluster, per the spacing scale above.
     This is a legibility fix to the existing nav, not a redesign — no new links, no sidebar, no dashboard.

6. **Alerts live on the same surface as content.** The `role="alert"` error banners (login/form errors, delete errors, the `/companies` "forbidden" response, not-found states) render inside the same card surface as normal content, not as a bare full-width banner alone on an otherwise empty page.

## What does not change

- No new routes, fields, screens, or API calls.
- No behavior change: the same `apiGet`/`apiPost`/`apiPatch`/`apiDelete` calls, the same role/404 handling, the same confirmation flow for delete.
- No dark/light toggle — one fixed theme, not two.
- No hand-authored color palette or new dependency — only DaisyUI's own built-in themes and existing component classes.
- Component tests keep asserting by role, label text, and visible text. Where a test breaks, it's because the restyle changed accessible structure (e.g. a list becoming a `table` changes its implicit ARIA role from `list` to `table`, so `getByRole` queries in the affected tests are updated to match), not because of a class name.
- `apps/api` is untouched — this is `apps/web`-only.

## Out of scope

- A hand-designed brand identity, logo, or custom color palette — still deferred, same as ADR-0006.
- Any new page, dashboard, or navigation beyond the active-link indicator described above.
- Responsive/mobile-specific layout work beyond what the existing `max-w-*` containers already provide.

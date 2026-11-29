# Spec: UI framework — Tailwind CSS and DaisyUI

Depends on: `docs/adr/0006-styling.md` (the tooling decision this spec rolls out), and every existing frontend spec whose screens this restyles — `docs/specs/0007-auth-ui.md`, `0008-company-ui.md`, `0009-contact-ui.md`, `0010-deal-ui.md`, `0011-user-management-ui.md`, `0013-delete-ui.md`.

## Why this comes next

Every screen in `apps/web` exists and works, but renders as unstyled HTML (ADR-0006's Context). ADR-0006 picked Tailwind CSS and DaisyUI; this spec is the screen-by-screen rollout ADR-0006 deliberately left to a spec, not itself.

This changes appearance only. No route, no behavior, no API call, and no test assertion about _what_ a screen does changes — only how it looks.

## Setup

- Add `tailwindcss`, `@tailwindcss/vite`, `daisyui` to `apps/web`'s `devDependencies` (per ADR-0006).
- `vite.config.ts` adds the `@tailwindcss/vite` plugin.
- One new stylesheet, `apps/web/src/index.css`:
  ```css
  @import "tailwindcss";
  @plugin "daisyui";
  ```
  imported once from `apps/web/src/main.tsx`.
- Every existing CSS Modules file (`*.module.css`) is deleted as the component that used it is restyled; `apps/web` ends this spec with none left.

## Rollout scope

Every screen gets the same kind of treatment — DaisyUI component classes (`btn`, `input`, `label`, `card`, `alert`, `table`, `link`) in place of bare HTML and CSS Modules classes, Tailwind utility classes for layout and spacing. No new component files are introduced to hold shared styling; each existing component keeps its own markup, just with different class names.

| Area                                                                            | What gets DaisyUI/Tailwind classes                                                                                                 |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `LoginPage`                                                                     | The login form and its fields, centered on the page.                                                                               |
| `CompanyForm` / `ContactForm` / `DealForm`, and the `User` create/edit forms    | Every field (`label` + `input`/`select`/`textarea`), the submit button, and the `role="alert"` error message.                      |
| `CompanyListPage` / `ContactListPage` / `DealListPage` / `UserListPage`         | The list itself (a DaisyUI `table`), and the "New…" link.                                                                          |
| `CompanyDetailPage` / `ContactDetailPage` / `DealDetailPage` / `UserDetailPage` | The read view's layout, the "Edit"/"Delete" buttons, and the `role="alert"` delete-error message (`docs/specs/0013-delete-ui.md`). |
| The signed-in shell (logout action, navigation between screens)                 | Wrapped in a simple top bar/nav styled with DaisyUI, replacing whatever default browser styling it has today.                      |

## What does not change

- No new routes, fields, or screens.
- No behavior change: the same `apiGet`/`apiPost`/`apiPatch`/`apiDelete` calls, the same role/404 handling, the same confirmation flow for delete.
- Component tests keep asserting by role, label text, and visible text (`screen.getByRole`, `getByLabelText`, `findByText`) exactly as they do today — Testing Library queries do not look at CSS classes, so restyling a component should not require rewriting its test. Where a test does break, it is because the restyle changed the accessible structure (e.g. a `<div>` that used to read as plain text now needs an explicit role), not because of a class name, and that break is fixed at the markup level, not by loosening the test.

## Out of scope for this spec

- A custom DaisyUI theme, brand colors, or logo — ADR-0006 explicitly deferred this to whenever a real design brief exists.
- Dark mode.
- Any redesign of navigation or information architecture beyond what's needed to make existing screens legible (e.g. no new dashboard, no sidebar).
- Any new screen, field, or route.
- Changing `apps/api` in any way — this is `apps/web`-only.

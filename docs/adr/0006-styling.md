# ADR-0006: Styling: Tailwind CSS and DaisyUI

Status: Accepted

## Context

ADR-0005 chose plain CSS (Vite's CSS Modules) and explicitly deferred a utility framework or component library, reasoning that the product had "no design-system brief" yet and that a framework was "a large, opinionated dependency this app has not earned yet." Its Consequences named the exact condition for revisiting that: "Revisit once enough screens exist to show repeated patterns worth extracting."

That condition is now met. `apps/web` has five screens (auth, companies, contacts, deals, user management), each repeating the same unstyled form, button, and inline-error pattern, and the Delete feature (`docs/specs/0013-delete-ui.md`) added a sixth repetition (a plain `<button>` plus a `role="alert"` paragraph) on every CRM detail page. The forms are functional but, in the product owner's words, currently "polos" (plain) to the point of not being usable as a real interface.

The same selection criteria as ADR-0001 apply, in the same order: supported release, compatibility with the rest of the stack, wide use and maturity, and the fewest moving parts.

Versions were read from the npm registry on 2026-11-29.

## Options considered

| Category              | Chosen                                                                | Also considered                                      | Why not                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Utility CSS framework | Tailwind CSS 4.3.5, via the official `@tailwindcss/vite` plugin 4.3.5 | Plain CSS / CSS Modules (status quo), MUI, Chakra UI | CSS Modules means hand-writing the same layout, spacing, and color rules on every screen; that duplication is now the repeated pattern ADR-0005 flagged, and solving it by hand is the kind of already-solved problem ADR-0001's "mature, widely used" criterion rules out. MUI and Chakra are full component libraries with their own theming runtime and React-specific component APIs — a bigger commitment, and more than this app needs just to make existing plain HTML elements look finished. Tailwind compiles utility classes at build time with no runtime JS, and `@tailwindcss/vite` needs no separate PostCSS config. |
| Component classes     | DaisyUI 5.8.3 (a Tailwind plugin, no separate runtime)                | Hand-written Tailwind utility classes only           | Every screen already uses plain HTML elements (`<button>`, `<input>`, a `role="alert"` paragraph). DaisyUI gives those elements one semantic class each (`btn`, `input`, `alert`) instead of a repeated string of utility classes per element, which is closer to how styling reads today and faster to apply across six screens than composing utilities by hand on each one.                                                                                                                                                                                                                                                      |

`daisyui@5.8.3` is a Tailwind CSS plugin with no runtime JavaScript footprint and no peer dependency conflicts with React 19.3.0 or Vite 8.3.3; it only requires Tailwind CSS, which this decision already adds.

## Decision

Add to `apps/web`: `tailwindcss`, `@tailwindcss/vite`, and `daisyui`, all as dev dependencies (they run at build time only; nothing ships a runtime library to the browser beyond the compiled CSS).

This supersedes the "Styling" row of ADR-0005. Existing CSS Modules usage is replaced screen by screen as each one is restyled, not in one pass; the rollout order and scope are a spec (`docs/specs/0014-ui-framework.md`), not this ADR, the same split ADR-0005 drew between the tooling choice and the screen-by-screen breakdown.

No custom DaisyUI theme is chosen here. DaisyUI ships with a default theme out of the box; adopting a custom brand theme is a separate decision for whenever this product has a design brief to build one from.

## Consequences

- `apps/web` gains its first styling dependency. This does not affect README's "Fixed technical constraints," since styling was never one of the categories fixed there.
- The app's visual language becomes DaisyUI's default theme (rounded corners, its default color palette) unless a custom theme is configured later, which is out of scope here.
- New screens or components should reach for Tailwind utility classes and DaisyUI component classes rather than adding new CSS Modules files, so styling stays in one system instead of two competing ones.
- If DaisyUI's default components need extensive overriding to fit a real requirement, that is a sign this app has outgrown a drop-in component plugin and needs an actual design system — a new ADR, not a workaround here.

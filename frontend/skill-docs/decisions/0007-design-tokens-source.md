# 0007 Design tokens from the assignment style guide

Status: Accepted
Date: 2026-12-16

## Context

ColdChain Pro needs a coherent cold-chain B2B operations UI. The provided HTML mockups (`landing.html`, `dashboard.html`) define the visual direction (Inter, Tailwind radii, mockup shadows/spacing). The frontend docs previously described an unrelated project style. Without one source of truth, components drift in color/spacing/status meaning.

## Decision

Use the HTML mockups as the visual source of truth, summarised in `frontend/skill-docs/design-system-writer/DESIGN.md` and `frontend/skill-docs/03-design-tokens.md` with assets beside them. Implement tokens in:

- `src/styles/tokens/colors.ts`: brand/navy/text/surface/canvas/border/status tokens mirrored from the mockups
- `src/styles/tokens/theme.ts`: light/dark maps built from colors
- `src/styles/tokens/spacing.ts`: 4 px scale (`1` = 4 px)
- `src/styles/tokens/typography.ts`: Inter/system stack (loaded as `--font-inter`), default Tailwind sizes, weights 400–800, line heights
- `src/styles/tokens/radius.ts`, `shadow.ts`, `breakpoints.ts`, `zIndex.ts`: Tailwind default radii + shadow tokens (`shadow-soft`, `shadow-card`, `shadow-card-hover`, `shadow-nav-active`, `shadow-tile-*`, `shadow-popover`, `shadow-action`)
- `src/styles/tokens/index.ts`: barrel
- `src/styles/globals.css`: Tailwind `@theme` tokens, light/dark variables, landing motion tokens/utilities (`.landing-container`, `.hero-fade`, `.pulse-dot`, `.landing-rise`, `.landing-bar`, `.landing-route`, `.landing-menu`, `.landing-link`, `[data-landing-reveal]`, `.landing-cta`, `.landing-secondary`, Lenis root rules), `.dot-online`, `.custom-scroll`

`frontend/skill-docs/03-design-tokens.md` is the implementation guardrail (tokens, status mapping, layout, typography, responsive, accessibility). Dashboard components use Tailwind utilities matching `dashboard.html`; the landing keeps the previous full-first-screen truck-photo hero with a white navbar (primary hover underline) and navy footer with primary CTA, token-based CSS motion and credited Unsplash industry photography. Mockup-specified arbitrary sizes are allowed, but no `X.Styles.module.css` files or raw hex utilities. Status is always label/icon + color. Design changes update docs + tokens + DESIGN.md together.

## Consequences

| Good                                        | Cost                                             |
| ------------------------------------------- | ------------------------------------------------ |
| UI matches assignment visual direction      | tokens must be kept in sync with style guide     |
| status meanings consistent across screens   | palette has to be followed without ad-hoc colors |
| accessible contrast/focus rules centralized | designers/agents must read docs before styling   |

## Alternatives rejected

| Option                                    | Why not                                            |
| ----------------------------------------- | -------------------------------------------------- |
| reuse previous project's arbitrary tokens | mismatches assignment screenshots/brand direction  |
| per-component hex values                  | breaks theme consistency and fails structure check |
| only CSS variables without TS tokens      | hard to compute runtime values like chart widths   |

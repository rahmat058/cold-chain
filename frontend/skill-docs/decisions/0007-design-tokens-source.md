# 0007 Design tokens from the assignment style guide

Status: Accepted
Date: 2026-12-16

## Context

ColdChain Pro needs a coherent cold-chain B2B operations UI. The assignment provides a design style guide and landing-page visual references. The frontend docs previously described an unrelated project style. Without one source of truth, components drift in color/spacing/status meaning.

## Decision

Use the assignment design style guide as the visual source of truth, embedded in `frontend/skill-docs/design-system-writer/DESIGN.md` with assets beside it. Implement tokens in:

- `src/styles/tokens/colors.ts`: brand/navy/text/surface/canvas/border/status tokens
- `src/styles/tokens/theme.ts`: light/dark maps built from colors
- `src/styles/tokens/spacing.ts`: 4 px scale (`1` = 4 px)
- `src/styles/tokens/typography.ts`: Poppins/system stack, sizes, weights, line heights
- `src/styles/tokens/radius.ts`, `shadow.ts`, `breakpoints.ts`, `zIndex.ts`
- `src/styles/tokens/index.ts`: barrel
- `src/styles/globals.css`: Tailwind `@theme` tokens plus light/dark theme variables

`frontend/skill-docs/03-design-tokens.md` is the implementation guardrail (tokens, status mapping, layout, typography, responsive, accessibility). Components use Tailwind token utilities from the `@theme` block only; no `X.Styles.module.css` files or arbitrary hex utilities (enforced by review per `frontend/skill-docs/13-review-checklist.md`). Status is always label/icon + color. Design changes update docs + tokens + DESIGN.md together.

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

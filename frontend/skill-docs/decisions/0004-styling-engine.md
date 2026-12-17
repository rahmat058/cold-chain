# 0004 Styling engine

Status: Accepted
Date: 2026-12-12

## Context

Every ColdChain Pro component owns its styles next to it. The operations console needs hover, focus, disabled, pending and responsive states plus the token-driven visual direction from the assignment style guide (`frontend/skill-docs/design-system-writer/DESIGN.md`). Styling must stay cheap at runtime, accessible and copyable by a new person or agent.

## Decision

CSS Modules, file name `X.Styles.module.css`, imported as a default object. Values come from CSS custom properties and/or TS tokens in `src/styles/tokens/`; **never hardcoded hex or magic spacing**.

```tsx
import type { ButtonProps } from './Button.Types'
import styles from './Button.Styles.module.css'

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  const classes = [styles.root, styles[variant], className].filter(Boolean).join(' ')
  return <button className={classes} {...props} />
}
```

```css
.root {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
}

.primary {
  background: var(--color-brand-600);
  color: var(--color-surface);
}
```

| Part        | Rule                                                                                                 |
| ----------- | ---------------------------------------------------------------------------------------------------- |
| file name   | `X.Styles.module.css`, same prefix as the folder                                                     |
| class names | camelCase inside the file, `root` is the outer element                                               |
| values      | tokens from `src/styles/tokens` or CSS variables from `globals.css`                                  |
| hex         | never in a `.Styles.module.css`, review (`13-review-checklist.md`) fails on it                       |
| global css  | only `src/styles/globals.css` and `src/index.css`                                                    |
| status      | pair color with readable label and/or icon (never color alone)                                       |
| layout      | use the 4 px spacing scale and responsive breakpoints from `frontend/skill-docs/03-design-tokens.md` |

## Why this over the others

| Option              | Why not now                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| typed style objects | no hover, focus, media query or pseudo-element; hard to keep tokens visible                       |
| Tailwind v4         | `.Styles` layer dies, JSX fills with class strings, design system stops being visible in one file |
| styled-components   | runtime cost, extra provider, class generation every render                                       |
| vanilla-extract     | good, but adds a build plugin before the first screen exists                                      |

## Consequences

| Good                                      | Cost                                             |
| ----------------------------------------- | ------------------------------------------------ |
| real CSS: hover, focus, media, animation  | no TS type check on class names                  |
| zero runtime; Next.js handles CSS Modules | one extra file per component                     |
| scoped hashed names, no collisions        | reading a class in devtools gives a hash         |
| theme tokens switch via `data-theme`      | tokens live in TS + `globals.css` (keep in sync) |

## Revisit when

| Signal                                                    | Then                                                              |
| --------------------------------------------------------- | ----------------------------------------------------------------- |
| a value must come from JS at runtime, like a chart height | keep it in `style` for that element only                          |
| the same rule repeats in many files                       | add a shared class/token, not another component                   |
| a design token needs a variant per component              | add the variable to tokens + `globals.css`, do not copy the value |

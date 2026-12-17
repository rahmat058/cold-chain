# 0004 Styling engine

Status: Accepted
Date: 2026-12-17

## Context

Every ColdChain Pro component owns its visual styling next to it. The operations console needs hover, focus, disabled, pending and responsive states plus the token-driven visual direction from the assignment style guide (`frontend/skill-docs/design-system-writer/DESIGN.md`). Styling must stay cheap at runtime, accessible and copyable by a new person or agent.

## Decision

Tailwind CSS v4 utility classes in JSX, configured through `@tailwindcss/postcss` (`postcss.config.mjs`) and design tokens declared in the `@theme` block of `src/styles/globals.css`. Values come from the root HTML mockups `landing.html` / `dashboard.html` (Inter, Tailwind default radii, mockup shadows/spacing) and tokens in `src/styles/tokens/`; mockup-specified arbitrary dimensions are allowed, but **no `*.module.css`, separate stylesheets or raw hex utilities** (inline-SVG mockup attributes are the exception).

```tsx
import { cn } from '@/utils/ClassNames.Utils'
import type { ButtonProps } from './Button.Types'

const variantClasses = {
  primary: 'bg-brand-600 text-text-on-brand hover:bg-brand-700',
  secondary: 'border border-brand-600/40 bg-white/90 text-brand-600 hover:bg-white',
} as const

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return (
    <button
      className={cn('rounded-lg px-6 py-2.5 text-sm font-semibold', variantClasses[variant], className)}
      {...props}
    />
  )
}
```

```css
@import 'tailwindcss';

@theme {
  --color-brand-600: #1665ff;
  --color-text-primary: #0f172a;
  --radius-lg: 0.5rem;
  --shadow-card: 0 2px 10px rgb(15 23 42 / 0.03);
}
```

| Part          | Rule                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------- |
| styling       | Tailwind CSS v4 utility classes in JSX; never `X.Styles.module.css` or separate stylesheet files                    |
| class merging | `cn()` from `src/utils/ClassNames.Utils.ts` (`clsx` + `tailwind-merge`) for conditional/override classes            |
| values        | match `landing.html` / `dashboard.html`; use token utilities for brand/status colors, radii and shadows             |
| hex           | never raw hex utilities like `bg-[#1a1a1a]`; use a theme token or standard Tailwind palette utility from the mockup |
| global css    | only `src/styles/globals.css` and `src/index.css`                                                                   |
| status        | pair color with readable label and/or icon (never color alone)                                                      |
| layout        | Tailwind 4 px scale including mockup half-steps (`gap-2.5`, `py-3.5`); mockup arbitrary sizes allowed (`h-[76px]`)  |
| formatting    | `prettier-plugin-tailwindcss` sorts classes consistently                                                            |

## Why this over the others

| Option              | Why not now                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------- |
| CSS Modules         | project standard is Tailwind CSS v4; extra `.module.css` files duplicate the token theme |
| typed style objects | no hover, focus, media query or pseudo-element; hard to keep tokens visible              |
| styled-components   | runtime cost, extra provider, class generation every render                              |
| vanilla-extract     | good, but adds another build plugin when Tailwind utility classes cover the need         |

## Consequences

| Good                                                | Cost                                                 |
| --------------------------------------------------- | ---------------------------------------------------- |
| real CSS: hover, focus, media, animation            | class strings live in JSX and need review discipline |
| zero runtime; Tailwind compiles only used utilities | class names are not TS type-checked                  |
| design tokens stay visible as utility names         | tokens live in TS + `@theme` (keep in sync)          |
| theme tokens switch via `data-theme`                | dark overrides must remain in `globals.css`          |

## Revisit when

| Signal                                                    | Then                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------ |
| a value must come from JS at runtime, like a chart height | keep it in `style` for that element only                           |
| the same rule repeats in many files                       | extract a component or shared class helper, not another stylesheet |
| a design token needs a variant per component              | add the variable to tokens + `@theme`, do not copy the value       |

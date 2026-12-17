# Design tokens

Tokens are the only place a raw visual value lives. Tailwind CSS v4 reads these tokens from the `@theme` block in `src/styles/globals.css`, so components use token-backed Tailwind utility classes (`bg-brand-600`, `text-text-secondary`, `p-4`, `rounded-lg`) instead of CSS Modules, hardcoded hex colors or magic numbers.

Design assignment source: the full Cold-Chain UI design style guide is embedded in `frontend/skill-docs/design-system-writer/DESIGN.md` (reference section) with assets in `frontend/skill-docs/design-system-writer/assets/`. This document is the frontend implementation guardrail for those tokens.

## Files

| File                               | Holds                                                     |
| ---------------------------------- | --------------------------------------------------------- |
| `src/styles/tokens/colors.ts`      | brand, navy, text, surface, canvas, border, status colors |
| `src/styles/tokens/theme.ts`       | light and dark maps built from colors                     |
| `src/styles/tokens/spacing.ts`     | 4 px spacing scale (`1` = 4 px)                           |
| `src/styles/tokens/typography.ts`  | font family, size, weight, line height                    |
| `src/styles/tokens/radius.ts`      | corner radii                                              |
| `src/styles/tokens/shadow.ts`      | elevation levels                                          |
| `src/styles/tokens/breakpoints.ts` | mobile, tablet, desktop widths                            |
| `src/styles/tokens/zIndex.ts`      | stacking order                                            |
| `src/styles/tokens/index.ts`       | one import point                                          |
| `src/styles/globals.css`           | Tailwind import, `@theme` tokens and light/dark variables |
| `postcss.config.mjs`               | Tailwind v4 PostCSS plugin (`@tailwindcss/postcss`)       |

## Color tokens

| Token                  | Hex       | Usage                                   |
| ---------------------- | --------- | --------------------------------------- |
| `color.brand.25`       | `#EBF3FF` | Hero badge icon backgrounds             |
| `color.brand.50`       | `#EFF6FF` | Soft blue backgrounds                   |
| `color.brand.100`      | `#DBEAFE` | Selected states, subtle highlights      |
| `color.brand.200`      | `#BFDBFE` | Feature icon borders                    |
| `color.brand.400`      | `#2B7FFF` | Logo mark gradient start                |
| `color.brand.450`      | `#1E88FF` | Active navigation gradient end          |
| `color.brand.500`      | `#1677FF` | Dashboard accent and active navigation  |
| `color.brand.600`      | `#1665FF` | Primary buttons and landing actions     |
| `color.brand.700`      | `#1456D9` | Hover / pressed primary                 |
| `color.navy.950`       | `#081C36` | Landing footer background               |
| `color.navy.900`       | `#0A1D37` | Dashboard sidebar and dark navigation   |
| `color.navy.800`       | `#102847` | Sidebar status card surface             |
| `color.text.primary`   | `#0F172A` | Dashboard headings and values           |
| `color.text.heading`   | `#0B192C` | Landing headings                        |
| `color.text.secondary` | `#64748B` | Supporting text                         |
| `color.text.muted`     | `#94A3B8` | Hints, timestamps, placeholders         |
| `color.surface`        | `#FFFFFF` | Cards and main surfaces                 |
| `color.surface.subtle` | `#F8FAFC` | Inputs, search fields and table headers |
| `color.canvas`         | `#F4F7FC` | Dashboard background                    |
| `color.hero`           | `#F4F8FF` | Landing hero background                 |
| `color.map.surface`    | `#EEF4FB` | Landing route widget surface            |
| `color.map.land`       | `#E8F0FA` | Landing route map background            |
| `color.map.canvas`     | `#EEF2F6` | Dashboard fleet map background          |
| `color.border`         | `#E2E8F0` | Card and input borders                  |
| `color.success`        | `#16A34A` | Normal / healthy state                  |
| `color.warning`        | `#D97706` | Attention required                      |
| `color.danger`         | `#DC2626` | Temperature breach / cooling failure    |
| `color.info`           | `#0284C7` | Informational status                    |
| `color.temp.frozen`    | `#2563EB` | Frozen temperature bucket               |
| `color.temp.chilled`   | `#10B981` | Chilled temperature bucket              |
| `color.temp.ambient`   | `#FBBF24` | Ambient temperature bucket              |
| `color.accent.green`   | `#10B981` | Active trucks metric tile               |
| `color.accent.purple`  | `#7C3AED` | Allocated pallets metric tile           |
| `color.accent.red`     | `#EF4444` | Alerts metric tile and map callouts     |
| `color.accent.online`  | `#22C55E` | Live and system-online indicators       |

Status chips use the Tailwind palette surfaces from the dashboard mockup (`bg-emerald-50 text-emerald-600`, `bg-amber-50 text-amber-600`, `bg-blue-50 text-blue-600`, `bg-rose-50 text-rose-600`, `bg-slate-100 text-slate-600`) so alert, trend and map colors stay consistent across screens.

### Temperature and operational status mapping

Use the same mapping in cards, tables, chips, alerts, map markers and charts:

| State                       | Color     | Label example     | Icon concept                |
| --------------------------- | --------- | ----------------- | --------------------------- |
| In range / healthy          | `#16A34A` | Stable            | snowflake / check           |
| Approaching limit / pending | `#D97706` | Warning / Pending | thermometer warning / clock |
| Out of range / critical     | `#DC2626` | Breach / Critical | alert triangle / fan alert  |
| Sensor unavailable          | `#64748B` | No signal         | thermometer-off             |

Status is never conveyed by color alone: pair it with a readable label and/or icon. Also label business states explicitly: truck statuses `AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`; booking statuses `CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`; emergency types `COOLING_FAILURE`, `TEMPERATURE_BREACH`; emergency severity `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`; emergency statuses `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED`; rescue plan statuses `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `DISPATCHED`, `FAILED`, `CANCELLED`; rescue allocation statuses `PROPOSED`, `RESERVED`, `DISPATCHED`, `CANCELLED`. For rescue candidates visually distinguish **recommended**, **eligible**, **requires approval** and **blocked/ineligible** with label + icon + color.

## Typography

```css
font-family:
  Poppins,
  ui-sans-serif,
  system-ui,
  -apple-system,
  BlinkMacSystemFont,
  'Segoe UI',
  sans-serif;
```

| Style     |     Size | Weight | Line height | Usage                                               |
| --------- | -------: | -----: | ----------: | --------------------------------------------------- |
| Display   | 48–56 px |    700 |    1.05–1.1 | Landing hero headline (`text-hero`, `leading-hero`) |
| H1        |    32 px |    700 |         1.2 | Page title                                          |
| H2        |    24 px |    650 |         1.3 | Section title                                       |
| H3        | 18–20 px |    600 |        1.35 | Card title                                          |
| Body      | 14–16 px |    400 |         1.5 | Main content                                        |
| Label     | 12–13 px |    500 |         1.4 | Form labels, table headers                          |
| Caption   | 11–12 px |    400 |         1.4 | Timestamps, helper text                             |
| KPI value | 28–32 px |    700 |         1.1 | Dashboard metrics (`text-kpi`)                      |

Use sentence case for headings and navigation. Do not shrink critical operational statuses below readable body/caption sizes.

## Spacing

Use a 4 px base spacing scale only:

| Token      | Value |
| ---------- | ----: |
| `space.1`  |  4 px |
| `space.2`  |  8 px |
| `space.3`  | 12 px |
| `space.4`  | 16 px |
| `space.5`  | 20 px |
| `space.6`  | 24 px |
| `space.8`  | 32 px |
| `space.10` | 40 px |
| `space.12` | 48 px |
| `space.16` | 64 px |

Dashboard shell: sidebar 240–256 px expanded / 72–80 px collapsed; top bar 64–72 px; main content 24–32 px outer padding; KPI grid 4 columns wide desktop, 2 tablet, 1 mobile; content 12-column grid; cards 16–24 px internal padding. Landing-page layout rules are reference-only for this prototype.

## Shape, borders and elevation

| Token            | Value                | Usage                    |
| ---------------- | -------------------- | ------------------------ |
| `radius.sm`      | 6 px                 | Inputs, compact chips    |
| `radius.md`      | 10 px                | Buttons, small panels    |
| `radius.lg`      | 14 px                | Dashboard cards          |
| `radius.xl`      | 20 px                | Hero panels, large cards |
| `radius.full`    | 9999 px              | Pills and avatars        |
| `border.default` | 1 px solid `#E2E8F0` | Cards and controls       |

Prefer borders plus subtle shadows; use `--shadow-card` and `--shadow-popover` instead of heavy floating effects.

## Responsive breakpoints

| Breakpoint |        Width | Behavior                                                             |
| ---------- | -----------: | -------------------------------------------------------------------- |
| Mobile     |     < 640 px | Single-column layout; sidebar becomes drawer; tables scroll or stack |
| Tablet     |  640–1023 px | Two-column KPI grid; collapsible sidebar; simplified map panel       |
| Desktop    | 1024–1439 px | Full dashboard shell; 2–3 content columns                            |
| Wide       |    ≥ 1440 px | Four KPI cards; balanced multi-column dashboard                      |

Preserve critical alerts and booking actions at every breakpoint. Never hide temperature status or available capacity on mobile.

## How a component reads a token

Use Tailwind utility classes generated from the `@theme` tokens in `globals.css`. Do not create `X.Styles.module.css` files:

```tsx
import { cn } from '@/utils/ClassNames.Utils'

export function Card({ className }: { className?: string }) {
  return <div className={cn('rounded-lg border border-border bg-surface p-4 text-text-primary', className)} />
}
```

Common token utility mapping:

- Colors: `bg-surface`, `bg-canvas`, `bg-brand-600`, `text-text-primary`, `text-text-secondary`, `text-success`, `text-warning`, `text-danger`, `border-border`, `bg-navy-900`
- Spacing: `p-1`..`p-16` (4 px scale: `p-1` = 4 px, `p-4` = 16 px)
- Radius: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-full`
- Typography: `text-xs`, `text-sm`, `text-md`, `text-lg`, `text-xl`, `text-display`, `font-medium`, `font-semibold`, `font-bold`, `leading-tight`
- Shadows: `shadow-card`, `shadow-popover`

Conditional, variant or overridable classes go through `cn()` (`clsx` + `tailwind-merge`) so conflicting utilities resolve correctly:

```tsx
const variantClasses = {
  primary: 'bg-brand-600 text-text-on-brand hover:bg-brand-700',
  secondary: 'border-brand-500/30 bg-surface text-brand-600 hover:border-brand-500 hover:bg-brand-50',
} as const

<button className={cn('rounded-md px-4 py-2 font-semibold', variantClasses[variant], className)} />
```

TypeScript imports token objects only when computing a runtime value, for example a chart width:

```ts
import { spacing } from '@/styles/tokens'

const barWidth = spacing[6]
```

## Theme switch

The theme is chosen by the `data-theme` attribute on the root element: absent or `light` uses light variables; `dark` uses dark variables. If theme switching is wired, one shared provider in `src/app/providers.tsx` owns the attribute; nothing else sets it.

## Typography, icons and accessibility

- Font stack: Poppins/system sans (loaded via `next/font/google` in `src/app/layout.tsx`, exposed as `--font-poppins`). Keep critical operational statuses readable.
- Icons: one consistent outline icon family; sizes 16 px dense tables, 18 px buttons, 20 px navigation, 24 px feature callouts; stroke width 1.75–2 px; rounded caps/joins; monochrome by default with semantic colors only for status.
- Logo variants live in `frontend/skill-docs/design-system-writer/assets/public/brand/`; UI icons in `.../assets/public/icons/`. Do not stretch/rotate/add shadows to the mark or mix filled/outline icon styles.
- WCAG 2.1 AA contrast, keyboard focus indicators on every interactive element, accessible names on icon-only controls, semantic headings/buttons/labels/tables, reduced-motion support, and non-map/list alternatives for map information.
- Data tables: header background `#F8FAFC`, header text 11–12 px medium muted navy, row height 52–60 px, subtle dividers, numeric values right-aligned where useful, status chips in a consistent column.
- Buttons: primary brand blue fill with white label; secondary white fill/brand blue text/thin blue-tinted border; ghost transparent with dark label; danger red fill or outline; heights 40–44 px standard, 32–36 px compact; visible hover/focus/disabled/loading states.

## Hard rules

| Rule                                      | Why                                                |
| ----------------------------------------- | -------------------------------------------------- |
| Tailwind utilities only; no `.module.css` | project styling pattern is Tailwind CSS v4         |
| No arbitrary hex utilities (`bg-[#...]`)  | use token utilities from `@theme`                  |
| No magic spacing (`p-[13px]`)             | use the 4 px token scale (`p-1`..`p-16`)           |
| No new color without a token              | add it to `@theme` + TS tokens; one source updates |
| Use `cn()` for conditional/merged classes | avoids conflicting utilities and manual joins      |
| Inline `style` only for a runtime value   | a width from data cannot live in a utility class   |
| Component never imports `globals.css`     | only `src/index.css` imports it                    |
| Status never color-only                   | pair with readable label and/or icon               |
| Reuse existing components/tokens          | no one-off styling or duplicate primitives         |

## Add a token

1. Add the value to the matching file in `src/styles/tokens`.
2. Export it from `src/styles/tokens/index.ts`.
3. Add the matching theme variable to `@theme` in `src/styles/globals.css`; if it must react to the theme, override it in `[data-theme='dark']`.
4. Update this doc and `DESIGN.md` if the design guardrail changes.
5. Review `frontend/skill-docs/13-review-checklist.md` and run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

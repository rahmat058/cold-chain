# Design tokens

Tokens are the only place a shared visual value lives. Tailwind CSS v4 reads these tokens from the `@theme` block in `src/styles/globals.css`, so components use token-backed Tailwind utility classes (`bg-brand-600`, `text-text-secondary`, `rounded-xl`, `shadow-card`, ...) instead of CSS Modules or hardcoded hex colors.

**Visual source of truth:** the root HTML mockups `landing.html` and `dashboard.html` are the canonical reference for typography, spacing, buttons, radii, borders and shadows. `frontend/skill-docs/design-system-writer/DESIGN.md` summarises the same direction. When a mockup differs from older guidance in the archival reference sections, the mockups win.

## Files

| File                               | Holds                                                     |
| ---------------------------------- | --------------------------------------------------------- |
| `src/styles/tokens/colors.ts`      | brand, navy, text, surface, canvas, border, status colors |
| `src/styles/tokens/theme.ts`       | light and dark maps built from colors                     |
| `src/styles/tokens/spacing.ts`     | 4 px spacing scale (`1` = 4 px)                           |
| `src/styles/tokens/typography.ts`  | font family, size, weight, line height                    |
| `src/styles/tokens/radius.ts`      | corner radii                                              |
| `src/styles/tokens/shadow.ts`      | elevation levels                                          |
| `src/styles/tokens/motion.ts`      | motion durations, easings and spring presets              |
| `src/styles/tokens/breakpoints.ts` | mobile, tablet, desktop widths                            |
| `src/styles/tokens/zIndex.ts`      | stacking order                                            |
| `src/styles/tokens/index.ts`       | one import point                                          |
| `src/styles/globals.css`           | Tailwind import, `@theme` tokens, keyframes and utilities |
| `postcss.config.mjs`               | Tailwind v4 PostCSS plugin (`@tailwindcss/postcss`)       |

## Color tokens

| Token                  | Hex       | Usage                                                            |
| ---------------------- | --------- | ---------------------------------------------------------------- |
| `color.brand.25`       | `#EBF3FF` | Hero quick-feature icon circles                                  |
| `color.brand.50`       | `#EFF6FF` | Soft blue backgrounds                                            |
| `color.brand.100`      | `#DBEAFE` | Selected states, eyebrow pills                                   |
| `color.brand.200`      | `#BFDBFE` | Feature icon borders                                             |
| `color.brand.400`      | `#2B7FFF` | Logo mark gradient start                                         |
| `color.brand.450`      | `#1E88FF` | Active sidebar gradient end                                      |
| `color.brand.500`      | `#1677FF` | Dashboard actions, active sidebar start, chart highlights        |
| `color.brand.600`      | `#1665FF` | Landing primary buttons, links, hero accent, nav hover underline |
| `color.brand.700`      | `#1456D9` | Hover / pressed primary                                          |
| `color.navy.950`       | `#081C36` | Landing footer and operations sidebar, dark surfaces             |
| `color.navy.900`       | `#0A1D37` | Dashboard sidebar                                                |
| `color.navy.800`       | `#102847` | Sidebar status card surface                                      |
| `color.text.primary`   | `#0F172A` | Dashboard headings and values                                    |
| `color.text.heading`   | `#0B192C` | Landing headings                                                 |
| `color.text.secondary` | `#64748B` | Supporting text                                                  |
| `color.text.muted`     | `#94A3B8` | Hints, timestamps, placeholders                                  |
| `color.surface`        | `#FFFFFF` | Cards and main surfaces                                          |
| `color.surface.subtle` | `#F8FAFC` | Inputs, search fields and table headers                          |
| `color.canvas`         | `#F4F7FC` | Dashboard background                                             |
| `color.hero`           | `#F4F8FF` | Landing hero background                                          |
| `color.map.surface`    | `#EEF4FB` | Landing route widget surface                                     |
| `color.map.land`       | `#E8F0FA` | Landing route map background                                     |
| `color.map.canvas`     | `#EEF2F6` | Fleet map background                                             |
| `color.map.road`       | `#D5E3F4` | Landing route widget road lines                                  |
| `color.border`         | `#E2E8F0` | Card and input borders                                           |
| `color.success`        | `#16A34A` | Normal / healthy state                                           |
| `color.warning`        | `#D97706` | Attention required                                               |
| `color.danger`         | `#DC2626` | Temperature breach / cooling failure                             |
| `color.info`           | `#0284C7` | Informational status                                             |
| `color.temp.frozen`    | `#2563EB` | Frozen temperature bucket                                        |
| `color.temp.chilled`   | `#10B981` | Chilled temperature bucket                                       |
| `color.temp.ambient`   | `#FBBF24` | Ambient temperature bucket                                       |
| `color.accent.green`   | `#10B981` | Active trucks metric tile                                        |
| `color.accent.purple`  | `#7C3AED` | Allocated capacity (pallets) metric tile                         |
| `color.accent.red`     | `#EF4444` | Alerts metric tile, map callouts, notification badges            |
| `color.accent.online`  | `#22C55E` | Live and system-online indicators                                |

The mockups also use standard Tailwind neutral/status palettes directly (`slate-*`, `emerald-*`, `amber-*`, `rose-*`, `blue-*`) for borders, table dividers, status chips and icon tints. Keep those exact utilities from the mockups rather than inventing new hex tokens.

### Operational status mapping

Use the same mapping in cards, tables, chips, alerts, map markers and charts:

| State                       | Color     | Label example     | Icon concept                |
| --------------------------- | --------- | ----------------- | --------------------------- |
| In range / healthy          | `#16A34A` | Stable            | snowflake / check           |
| Approaching limit / pending | `#D97706` | Warning / Pending | thermometer warning / clock |
| Out of range / critical     | `#DC2626` | Breach / Critical | alert triangle / fan alert  |
| Sensor unavailable          | `#64748B` | No signal         | thermometer-off             |

Status is never conveyed by color alone: pair it with a readable label and/or icon. Label business states explicitly: truck statuses `AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`; booking statuses `CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`; emergency types `COOLING_FAILURE`, `TEMPERATURE_BREACH`; emergency severity `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`; emergency statuses `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED`; rescue plan statuses `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `DISPATCHED`, `FAILED`, `CANCELLED`; rescue allocation statuses `PROPOSED`, `RESERVED`, `DISPATCHED`, `CANCELLED`. Visually distinguish rescue candidates **recommended**, **eligible**, and **blocked/ineligible** with label + color.

## Typography

The app loads **Poppins** (weights 400–800) with `next/font/google` in `src/app/layout.tsx` as `--font-poppins`; `globals.css` maps it to `font-sans`, `font-body` and `font-heading`. The HTML mockups were authored with Inter, but Poppins is the shipped global family.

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

The Tailwind type scale matches the mockups' default scale:

| Utility     | Size  | Usage in mockups                                       |
| ----------- | ----- | ------------------------------------------------------ |
| `text-2xs`  | 11 px | Custom token for `text-[11px]` micro labels / badges   |
| `text-xs`   | 12 px | Table headers, captions, small meta                    |
| `text-sm`   | 14 px | Nav links, buttons, body copy, form labels             |
| `text-base` | 16 px | Hero paragraph (`sm:text-[17px]`), section subtitles   |
| `text-lg`   | 18 px | Card/section titles                                    |
| `text-xl`   | 20 px | Wordmark                                               |
| `text-2xl`  | 24 px | Page titles, section headings (`sm:text-3xl`)          |
| `text-3xl`  | 30 px | Section headings on desktop                            |
| `text-4xl`  | 36 px | Hero headline on mobile (`sm:text-5xl lg:text-[46px]`) |
| `text-5xl`  | 48 px | Hero headline on tablet                                |
| `text-6xl`  | —     | Not used                                               |

Custom tokens `text-kpi` (28 px), `text-display` (32 px), `text-hero` (52 px), `text-xxl` (24 px) remain available, and custom sizes `text-[10px]`, `text-[15px]`, `text-[17px]`, `text-[28px]`, `text-[46px]`, `text-[52px]` are allowed where they reproduce mockup or redesign sizes. Weights use the Tailwind defaults: `font-normal` 400, `font-medium` 500, `font-semibold` 600, `font-bold` 700, `font-extrabold` 800. Headings use `tracking-tight`. The landing hero uses `text-4xl sm:text-5xl lg:text-[46px]` with `.landing-headline` (`line-height: var(--leading-hero)`); dashboard page titles use `leading-tight`.

Use sentence case for headings and navigation. Never shrink critical operational statuses below readable body/caption sizes.

## Spacing and layout

Use Tailwind's 4 px spacing scale (`1` = 4 px). The mockups also use half steps (`gap-2.5` = 10 px, `py-3.5` = 14 px, `gap-1.5` = 6 px). Exact mockup dimensions are allowed as arbitrary values:

- Landing header: fixed floating glass pill (`rounded-full border border-white/60 bg-surface/55 shadow-card-hover backdrop-blur-xl backdrop-saturate-150`) overlaying the hero, `.landing-nav-bar` height `var(--landing-nav-height)` (64 px), `.landing-container` max-width 80rem with 16/24/32 px inline gutters; nav link hover underline uses `brand-600`.
- Landing hero: previous truck-photo composition with `/images/hero-truck.jpg` via `next/image` (`fill`, `sizes="100vw"`, `priority`) and right-shifted crop (`scale-[1.07] translate-x-[5%]`), `.hero-fade` overlay (lighter center fade so the right-side truck photo stays visible), `.landing-hero-frame` min-height `100svh` with the fixed glass navbar overlaying the top, 6/6 grid at `lg`, quick-feature strip, and floating `.shadow-card` widgets; footer uses `bg-navy-950` with `text-text-on-brand` copy and a primary `.landing-cta` CTA.
- Landing sections below the hero: features/industries `py-24 sm:py-32`, visibility `py-20 sm:py-28`, leaders/footer `py-16 sm:py-20`; 32 px section column gap; one container width.
- Dashboard shell: sidebar `w-[250px]`, top bar `h-16`, main padding `p-4 sm:p-6`, vertical rhythm `space-y-6` (24 px).
- KPI grid: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5`.
- Content grid: `lg:grid-cols-12 gap-5` with spans 3 / 5 / 4.
- Cards: `p-5` (20 px) for dashboard cards; landing feature/industry cards `p-5`/`p-6`.
- Table row padding: `py-3.5` (14 px), header `pb-3`.

## Shape, borders and elevation

Radii use the Tailwind default scale the mockups were built with:

| Utility        | Value  | Usage in mockups                                                     |
| -------------- | ------ | -------------------------------------------------------------------- |
| `rounded-sm`   | 4 px   | Compact inline elements                                              |
| `rounded-md`   | 6 px   | Code tags, tiny controls                                             |
| `rounded-lg`   | 8 px   | Landing nav CTA, dashboard "View Details", inputs, sidebar nav items |
| `rounded-xl`   | 12 px  | Hero CTA buttons, icon tiles, map overlays, small feature panels     |
| `rounded-2xl`  | 16 px  | Dashboard KPI/chart/table/map cards, landing feature/industry cards  |
| `rounded-3xl`  | 24 px  | Large marketing surfaces if needed                                   |
| `rounded-full` | 9999px | Pills, avatars, status dots, icon circles                            |

Shadows are tokenised from the mockup values:

| Utility              | Value                                | Usage                                 |
| -------------------- | ------------------------------------ | ------------------------------------- |
| `shadow-soft`        | `0 1px 2px rgb(15 23 42 / 0.03)`     | Date pill, compact dashboard controls |
| `shadow-card`        | `0 2px 10px rgb(15 23 42 / 0.03)`    | Dashboard cards                       |
| `shadow-card-hover`  | `0 6px 18px rgb(15 23 42 / 0.05)`    | KPI card hover                        |
| `shadow-nav-active`  | `0 4px 12px rgb(22 119 255 / 0.35)`  | Active sidebar item                   |
| `shadow-tile-brand`  | `0 4px 12px rgb(22 119 255 / 0.3)`   | Shipments KPI icon tile               |
| `shadow-tile-green`  | `0 4px 12px rgb(16 185 129 / 0.3)`   | Trucks KPI icon tile                  |
| `shadow-tile-purple` | `0 4px 12px rgb(124 58 237 / 0.3)`   | Pallets KPI icon tile                 |
| `shadow-tile-red`    | `0 4px 12px rgb(239 68 68 / 0.3)`    | Alerts KPI icon tile                  |
| `shadow-danger`      | `0 4px 12px rgb(220 38 38 / 0.25)`   | Danger outline button hover           |
| `shadow-popover`     | `0 8px 24px rgb(15 23 42 / 0.12)`    | Floating map overlay card             |
| `shadow-action`      | `0 10px 24px rgb(22 101 255 / 0.28)` | Landing primary CTA                   |

Landing primary CTAs use `shadow-action` and the floating hero widgets use `shadow-card`; the remaining landing surfaces use a single border with no wide shadow. Borders use `border-border` or the token opacity variants shown in the dashboard mockups.

### Component recipes from the mockups

- **Primary buttons (landing nav/hero/footer):** `LinkButton size="lg"` with `.landing-cta` — `rounded-xl px-6 py-3 text-sm font-semibold text-text-on-brand bg-brand-600 hover:bg-brand-700 shadow-action`; active press `translateY(1px)`; one filled primary recipe page-wide.
- **Secondary buttons (landing hero and alerts):** `LinkButton variant="secondary" size="lg"` with `.landing-secondary` — `rounded-xl px-6 py-3 text-sm text-brand-600 bg-surface border border-brand-600/40`; hover changes background colour only.
- **Dashboard small action:** `rounded-lg px-3 py-1.5 text-xs font-medium bg-brand-500 text-white shadow-sm hover:bg-blue-700`.
- **Sidebar item:** `rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white`; active `bg-gradient-to-r from-brand-500 to-brand-450 text-white shadow-nav-active`.
- **Dashboard card:** `rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card`.
- **Landing feature/visibility panels:** `rounded-2xl border border-border bg-surface` with no wide shadow; the restored hero keeps the mockup's floating `shadow-card` widgets. **Landing industry cards:** `group rounded-2xl border border-border bg-surface overflow-hidden`, hover `-translate-y-1 shadow-xl shadow-navy-950/5`, image `group-hover:scale-105`, circular arrow fills primary on group hover (user-supplied motif; waiver 11).
- **Trusted-by labels:** compact icon+label items using `rounded-full bg-brand-50 text-brand-600` (36 px circles) beside `text-base sm:text-lg font-semibold text-text-heading` labels inside the divided 3-column strip.
- **Status pill:** `rounded-full px-2.5 py-1 text-2xs font-semibold` with `bg-emerald-50 text-emerald-600` / `bg-amber-50 text-amber-600` / `bg-rose-50 text-rose-600` / `bg-blue-50 text-blue-600` / `bg-slate-100 text-slate-600`.
- **Form control:** `rounded-lg border border-slate-200 bg-surface-subtle px-3.5 py-2 text-sm` with `focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20`.
- **Table:** card wrapper; header `border-b border-slate-100 text-2xs uppercase tracking-wider text-slate-400`; rows `divide-y divide-slate-100 text-xs`.

## Motion and custom utilities

Motion is split into CSS values for paint-time effects and a typed TypeScript mirror for `motion/react`:

- Motion tokens: `--ease-enter`, `--ease-exit`, `--ease-toggle`, `--dur-micro` (120 ms), `--dur-short` (220 ms), `--dur-long` (480 ms), `--dur-hero` (760 ms) and `--landing-nav-height` (64 px) in `globals.css`; `src/styles/tokens/motion.ts` mirrors the easings/durations in seconds and adds the reveal, bar, marker and nav spring presets. Change both mirrors together.
- `.landing-container` — capped 80rem container with token padding; `.landing-nav-bar` — nav height for the fixed floating glass pill; `.landing-hero-frame` — full-viewport hero minimum height `100svh`; `.landing-headline` — hero line-height `var(--leading-hero)`.
- `.hero-fade` and `.pulse-dot` — restored previous-hero overlay gradient and live-status pulse. `.dot-online` is the sidebar System Online dot. These stay CSS and are disabled under `prefers-reduced-motion`.
- `.landing-rise` + `[data-step]` — paint-time hero entrance for above-the-fold copy and floating widget frames. It intentionally stays CSS so the hero does not wait for hydration (the hero image is the LCP).
- `.landing-link` (primary `brand-600` underline `scaleX` on hover/focus), `.landing-cta` / `.landing-secondary` (named transition properties and `:active` press).
- Marketing motion/react system: shared `MarketingLayout` scopes `LazyMotion` + `domAnimation` (strict) + `MotionConfig reducedMotion="user"` + Lenis to all marketing pages; shared `Reveal`/`RevealItem` molecules run whileInView fade-up staggers once (`viewport={{ once: true }}`); landing-only `LandingBar` springs `scaleX` capacity fills, `LandingRoutePath` animates `pathLength`, `LandingMapMarker` pops SVG pins and `LandingParallax` moves the hero photo 0→72 px on scroll; the navbar condenses using `useScroll`/`useSpring`; the mobile menu uses `AnimatePresence`. Use `m.*` inside `LazyMotion strict` (never `motion.*` or a direct `framer-motion` import) and keep new sections as Server Components with client motion wrappers.
- Hero Watch Demo player: the Landing secondary Watch Demo button opens the shared Base UI `Dialog` template styled as a full-frame 16:9 navy video modal with rounded corners, overlay fade/blur and panel fade/zoom/rise (`duration-300`, `motion-reduce:animate-none`). A circular danger-styled `X` close button is centered half-inside and half-outside the top-right corner. The privacy-enhanced YouTube iframe mounts only while open with autoplay and sound enabled on open, and shows a graceful fallback when `DEMO_VIDEO_URL` in `Landing/Parts/LandingDemo.Utils.ts` is empty or invalid.
- Reduced motion: `MotionConfig` suppresses transform/layout animation, and Lenis smoothing, the nav height spring, parallax and route draws are disabled through `useReducedMotion`; the CSS `prefers-reduced-motion` block pins the nav height, parallax, markers, bars and routes to their final state and disables the remaining hero/pulse/link/button effects. Bars, markers and reveals land in their final state instead of animating.
- No-JS: motion's server-rendered initial styles are overridden by the `@media (scripting: none)` fallback for `[data-motion-reveal]`, `[data-motion-reveal-item]`, `[data-motion-marker]`, `[data-motion-bar]` and `[data-motion-route]`, so content and data-viz stay visible.
- `.custom-scroll` — thin tokenised table scrollbars; landing uses the supplied brand mark, monochrome currentColor feature icons, and the Lucide `Icon` atom.

## How a component reads a token

Use Tailwind utility classes generated from the `@theme` tokens in `globals.css`. Do not create `X.Styles.module.css` files:

```tsx
import { cn } from '@/utils/ClassNames.Utils'

export function Card({ className }: { className?: string }) {
  return <div className={cn('rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card', className)} />
}
```

Common token utility mapping:

- Colors: `bg-surface`, `bg-canvas`, `bg-brand-600`, `text-text-primary`, `text-text-secondary`, `text-success`, `text-warning`, `text-danger`, `border-border`, `bg-navy-900`
- Radius: `rounded-sm`..`rounded-3xl`, `rounded-full`
- Shadows: `shadow-soft`, `shadow-card`, `shadow-card-hover`, `shadow-nav-active`, `shadow-tile-*`, `shadow-danger`, `shadow-popover`, `shadow-action`
- Typography: `text-2xs`, `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`, `font-medium`, `font-semibold`, `font-bold`, `font-extrabold`

Conditional, variant or overridable classes go through `cn()` (`clsx` + `tailwind-merge`) so conflicting utilities resolve correctly.

TypeScript imports token objects only when computing a runtime value, for example a chart fill:

```ts
import { colors } from '@/styles/tokens'

const chartColors = { frozen: colors.temperature.frozen }
```

## Theme switch

The theme is chosen by the `data-theme` attribute on the root element: absent or `light` uses light variables; `dark` uses dark variables. If theme switching is wired, one shared provider in `src/app/providers.tsx` owns the attribute; nothing else sets it.

## Typography, icons and accessibility

- Font stack: Poppins via `next/font/google` in `src/app/layout.tsx` (`--font-poppins`). Keep critical operational statuses readable.
- Icons: the landing uses the supplied brand mark files, monochrome currentColor quick-feature/fleet/leader icons, and the shared `Icon` atom (`lucide-react`) inline, one stroke width; icon tiles use token backgrounds and semantic colours; shared `Icon` sizes are 12/14/16/20/24 px with stroke width 1.8–2.2. Monochrome by default with semantic colours only for status.
- Logo variants live in `frontend/skill-docs/design-system-writer/assets/public/brand/`; UI icons in `.../assets/public/icons/`. Landing brand marks use the supplied mockup SVGs; the operations sidebar uses the `Icon` atom (`lucide-react`).
- WCAG 2.1 AA contrast, keyboard focus indicators on every interactive element, accessible names on icon-only controls, semantic headings/buttons/labels/tables, reduced-motion support, and non-map/list alternatives for map information (recharts donut has a visible legend + total label and `role="img"`).
- Data tables: subtle dividers, header text 11–12 px uppercase muted, row padding `py-3.5`, status chips in a consistent column, horizontal scroll via `.custom-scroll`.
- Buttons: primary brand blue fill with white label; secondary white fill/brand blue text/blue-tinted border; ghost transparent with dark label; destructive red outline/text; `destructive-text` red text without border; visible hover/focus/disabled/loading states; disable while requests are pending.
- Charts: use **Recharts** (`recharts` dependency) for the dashboard temperature distribution donut with palette from `temperature` tokens, center total label and legend rows; never color-only.

## Hard rules

| Rule                                                                | Why                                                                                                |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Reproduce `landing.html` / `dashboard.html` spacing, radii, shadows | the HTML mockups are the canonical visual reference                                                |
| Tailwind utilities only; no `.module.css`                           | project styling pattern is Tailwind CSS v4                                                         |
| Use token utilities for brand/status colors                         | `globals.css` `@theme` + TS tokens stay in sync                                                    |
| Mockup-specified arbitrary sizes are allowed                        | e.g. `h-[76px]`, `w-[250px]`, `text-[15px]`, `shadow-[...]` only when lifted directly from mockups |
| Inline SVG may keep mockup hex attributes                           | logos, feature badges and illustrations copied from mockups                                        |
| Use `cn()` for conditional/merged classes                           | avoids conflicting utilities and manual joins                                                      |
| Inline `style` only for a runtime value                             | progress widths and object positions from data                                                     |
| Component never imports `globals.css`                               | only `src/index.css` imports it                                                                    |
| Status never color-only                                             | pair with readable label and/or icon                                                               |
| Reuse existing components/tokens                                    | no one-off styling or duplicate primitives                                                         |

## Add a token

1. Add the value to the matching file in `src/styles/tokens`.
2. Export it from `src/styles/tokens/index.ts`.
3. Add the matching theme variable to `@theme` in `src/styles/globals.css`; if it must react to the theme, override it in `[data-theme='dark']`.
4. Update this doc and `DESIGN.md` if the design guardrail changes.
5. Review `frontend/skill-docs/13-review-checklist.md` and run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

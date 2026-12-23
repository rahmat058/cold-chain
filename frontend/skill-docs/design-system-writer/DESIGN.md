# ColdChain Pro — Product Design System (frontend/skill-docs/design-system-writer/DESIGN.md)

> Visual and UX source of truth. Derived from the migrated ColdChain Pro design requirements below and `skills/prd-writer/PRD.md`, aligned with `frontend/skill-docs/03-design-tokens.md` and `frontend/skill-docs/04-components.md`.
>
> **Canonical visual reference:** the root HTML mockups `landing.html` and `dashboard.html` were converted into the React screens. Their layout, Tailwind radii, spacing, shadows, button treatments and card recipes are authoritative; the app ships Poppins in place of the mockups' Inter. The values in sections 2–5 and 7 below mirror those mockups. The archival "Cold-Chain Logistics UI Design Style Guide" at the bottom is historical context only and is superseded wherever it differs.

## 1. Visual Direction and Principles

ColdChain Pro is a B2B cold-chain logistics operations console: white surfaces, deep navy navigation, cool blue actions, clear operational data hierarchy, subtle borders and restrained elevation.

Principles:

- **Operational clarity first:** dispatchers understand capacity, temperature status and active incidents at a glance.
- **Calm, trustworthy visual language:** cool neutrals and restrained blue accents, no decorative gradient noise.
- **Status must be explicit:** never convey status by color alone; pair color with a label and/or icon.
- **Dense but readable:** information-rich dashboards preserve whitespace, alignment and legible type.
- **Consistent components:** reuse status chips, cards, tables, alerts and icon sizes across screens.
- **Safety-focused tone:** red only for critical incidents; amber for warnings.

Brand: `ColdChain Pro`, geometric sans-serif wordmark with a simple snowflake mark. Compact symbol + wordmark in navbar; symbol-only mark for collapsed navigation and favicon. Tagline references: "Safe Cargo. Healthy Tomorrow.", "Your cold chain, our priority."

## 2. Color Tokens

These implementation tokens mirror the HTML mockups. Source files: `frontend/src/styles/tokens/colors.ts` and the `@theme` block in `frontend/src/styles/globals.css` (consumed by Tailwind CSS v4). Components use Tailwind token utilities for brand/status colors and the mockup's own Tailwind palette utilities (`slate-*`, `emerald-*`, `amber-*`, `rose-*`, `blue-*`) for borders, chips and icon tints; no `*.module.css` files.

| Token                  | Hex       | Usage                                                        |
| ---------------------- | --------- | ------------------------------------------------------------ |
| `color.brand.25`       | `#EBF3FF` | Hero badge icon backgrounds                                  |
| `color.brand.50`       | `#EFF6FF` | Soft blue backgrounds                                        |
| `color.brand.100`      | `#DBEAFE` | Selected states, subtle highlights                           |
| `color.brand.200`      | `#BFDBFE` | Feature icon borders                                         |
| `color.brand.400`      | `#2B7FFF` | Logo mark gradient start                                     |
| `color.brand.450`      | `#1E88FF` | Active navigation gradient end                               |
| `color.brand.500`      | `#1677FF` | Dashboard accent and active navigation                       |
| `color.brand.600`      | `#1665FF` | Primary buttons, landing actions, nav hover underline        |
| `color.brand.700`      | `#1456D9` | Hover / pressed primary                                      |
| `color.navy.950`       | `#081C36` | Landing footer, operations sidebar, dark navigation surfaces |
| `color.navy.900`       | `#0A1D37` | Dashboard sidebar and dark navigation                        |
| `color.navy.800`       | `#102847` | Sidebar status card surface                                  |
| `color.text.primary`   | `#0F172A` | Dashboard headings and values                                |
| `color.text.heading`   | `#0B192C` | Landing headings                                             |
| `color.text.secondary` | `#64748B` | Supporting text                                              |
| `color.text.muted`     | `#94A3B8` | Hints, timestamps, placeholders                              |
| `color.surface`        | `#FFFFFF` | Cards and main surfaces                                      |
| `color.surface.subtle` | `#F8FAFC` | Inputs, search fields and table headers                      |
| `color.canvas`         | `#F4F7FC` | Dashboard background                                         |
| `color.hero`           | `#F4F8FF` | Landing hero background                                      |
| `color.map.surface`    | `#EEF4FB` | Landing route widget surface                                 |
| `color.map.land`       | `#E8F0FA` | Landing route map background                                 |
| `color.map.canvas`     | `#EEF2F6` | Dashboard fleet map background                               |
| `color.border`         | `#E2E8F0` | Card and input borders                                       |
| `color.success`        | `#16A34A` | Normal / healthy state                                       |
| `color.warning`        | `#D97706` | Attention required                                           |
| `color.danger`         | `#DC2626` | Temperature breach / cooling failure                         |
| `color.info`           | `#0284C7` | Informational status                                         |
| `color.temp.frozen`    | `#2563EB` | Frozen temperature bucket                                    |
| `color.temp.chilled`   | `#10B981` | Chilled temperature bucket                                   |
| `color.temp.ambient`   | `#FBBF24` | Ambient temperature bucket                                   |
| `color.accent.green`   | `#10B981` | Active trucks metric tile                                    |
| `color.accent.purple`  | `#7C3AED` | Allocated capacity (pallets) metric tile                     |
| `color.accent.red`     | `#EF4444` | Alerts metric tile and map callouts                          |
| `color.accent.online`  | `#22C55E` | Live and system-online indicators                            |

### Operational status mapping

Use this mapping consistently in cards, tables, chips, alerts and charts.

| State                       | Token/hex                | Label example     | Icon concept                |
| --------------------------- | ------------------------ | ----------------- | --------------------------- |
| In range / healthy          | success `#16A34A`        | Stable            | snowflake / check           |
| Approaching limit / pending | warning `#D97706`        | Warning / Pending | thermometer warning / clock |
| Out of range / critical     | danger `#DC2626`         | Breach / Critical | alert triangle / fan alert  |
| Sensor unavailable          | text secondary `#64748B` | No signal         | thermometer-off             |

Also label business states explicitly: truck statuses `AVAILABLE`, `IN_TRANSIT`, `OUT_OF_SERVICE`, `MAINTENANCE`; booking statuses `CONFIRMED`, `CANCELLED`, `DISRUPTED`, `COMPLETED`; emergency types `COOLING_FAILURE`, `TEMPERATURE_BREACH`; emergency severity `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`; emergency statuses `DETECTED`, `PLANNING`, `PENDING_APPROVAL`, `APPROVED`, `DISPATCHED`, `COMPLETED`, `REJECTED`, `CANCELLED`, `FAILED`; rescue plan statuses `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `DISPATCHED`, `FAILED`, `CANCELLED`; rescue allocation statuses `PROPOSED`, `RESERVED`, `DISPATCHED`, `CANCELLED`.

For rescue candidates visually distinguish **recommended**, **eligible**, **requires approval** and **blocked/ineligible** using label + icon + color, not color alone.

## 3. Typography

Font stack (loaded in `src/app/layout.tsx` as `--font-poppins` and mapped to `font-sans`/`font-body`):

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

| Style            | Size            |  Weight | Line height | Usage                                                |
| ---------------- | --------------- | ------: | ----------: | ---------------------------------------------------- |
| Landing hero     | 36 / 48 / 46 px |     800 |        1.12 | `text-4xl sm:text-5xl lg:text-[46px] leading-[1.12]` |
| Section heading  | 24 / 30 px      |     700 |         1.2 | `text-2xl sm:text-3xl`                               |
| Page title / KPI | 24 px / 28 px   |     700 |         1.2 | Dashboard `h1`, KPI values `text-[28px]`             |
| Card title       | 15–16 px        |     700 |         1.2 | Landing feature titles, dashboard card titles        |
| Body             | 14 / 16–17 px   |     400 |         1.5 | Buttons, nav, paragraphs                             |
| Label / meta     | 11–12 px        | 500–600 |        1.35 | Form labels, captions, badges, table headers         |
| Micro            | 10–11 px        | 500–600 |        1.35 | Widget captions (`text-[10px]`, `text-2xs`)          |

Use sentence case for headings and navigation. Never shrink critical operational statuses below readable body/caption sizes.

## 4. Spacing and Layout System

Use Tailwind's 4 px spacing scale (`p-4`, `gap-5`, `space-y-6`, ...) including the half steps in the mockups (`gap-2.5`, `py-3.5`). Exact mockup dimensions are allowed as arbitrary values (`h-[76px]`, `w-[250px]`, `max-w-[235px]`, `w-[340px]`, `min-h-[210px]`, `text-[15px]`).

| Token     | Value | Token      | Value |
| --------- | ----: | ---------- | ----: |
| `space.1` |  4 px | `space.6`  | 24 px |
| `space.2` |  8 px | `space.8`  | 32 px |
| `space.3` | 12 px | `space.10` | 40 px |
| `space.4` | 16 px | `space.12` | 48 px |
| `space.5` | 20 px | `space.16` | 64 px |

Dashboard shell (from `dashboard.html`):

- Sidebar: `w-[250px]`, `h-16` brand header, nav `px-3.5 py-5 space-y-1.5`, items `px-3.5 py-2.5 rounded-lg`.
- Top bar: `h-16`, `px-4 sm:px-6`, search `max-w-80`.
- Main content: `p-4 sm:p-6`, `space-y-6`.
- KPI grid: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5`.
- Content grid: `lg:grid-cols-12 gap-5` with spans 3 / 5 / 4.
- Cards: `p-5`; landing feature/industry cards `p-5`–`p-6`.

Landing page (Workbench product tour with the previous truck-photo hero restored by request):

- Nav: fixed floating glass pill (`rounded-full border border-white/60 bg-surface/55 shadow-card-hover backdrop-blur-xl backdrop-saturate-150` inside `.landing-container` with pointer-events only on the pill/menu, overlaying the hero so the hero gradient and image show through the glass, plus a matching rounded mobile-menu panel, brand mark icon and single-line ColdChain wordmark); `.landing-container` is capped at 80rem with 16/24/32 px gutters and `.landing-nav-bar` height is `var(--landing-nav-height)` (64 px); nav link hover underscore uses the primary `brand-600` underline; landing CTA and secondary buttons use pill `rounded-full` corners. On scroll the pill condenses from 64 px to 56 px with a spring and shifts to a more opaque glass; the mobile menu enters/exits through `AnimatePresence`.
- Hero: previous actual composition — full-bleed local truck photo `/images/hero-truck.jpg` rendered through `next/image` (`fill`, `sizes="100vw"`, `priority`) with a right-shifted crop (`scale-[1.07] translate-x-[5%]`) and the `.hero-fade` overlay (lighter center fade so the right-side truck stays visible), `.landing-hero-frame` min-height `100svh` for a full first screen under the fixed navbar, 12-column grid with a 6/6 split, quick-feature strip, and floating temperature / live fleet / disruption map widgets using `shadow-card`. Hero copy and widget frames keep the paint-time `.landing-rise` CSS entrance; the photo gets a subtle scroll-linked parallax, the capacity bars spring-fill and the route/pins animate in.
- Footer: navy surface (`bg-navy-950`) with `text-text-on-brand` copy and a primary `Get Started` CTA (`.landing-cta`).
- Industries: asymmetric photo cards `rounded-2xl border border-border bg-surface`; hover lifts `-translate-y-1`, adds a tinted `shadow-xl shadow-navy-950/5`, zooms the photo `group-hover:scale-105` and fills the circular arrow primary (user-supplied card motif; waiver 11). Card motion transitions the native `translate` and `box-shadow` properties with `ease-out` so hover and leave both feel smooth. Cards join the motion grid reveal; the hover treatment stays CSS.
- Leaders: `Trusted by Industry Leaders` strip uses icon circles (`bg-brand-50 text-brand-600`) with labels at `text-base sm:text-lg`, replacing the earlier oversized plain text.
- Sections below the hero: features and industries `py-24 sm:py-32`, visibility `py-20 sm:py-28`, leaders `py-16 sm:py-20`, footer `py-16 sm:py-20`; single container width, 32 px section column gap, left-aligned heading blocks, one primary pill button recipe (`.landing-cta rounded-full`), and orchestrated motion/react reveals (`Reveal`/`RevealItem` from `components/molecules` with a 60–80 ms stagger) under the shared `MarketingLayout` Lenis smooth-scrolling shell used by Landing and `/privacy`, `/terms`, `/contact`.
- Marketing subpages (`/privacy`, `/terms`, `/contact`): shared `MarketingLayout` shell and `MarketingPageHero` hero band with `.landing-rise`; asymmetric 12-column content with sticky table-of-contents/utility cards, three-card summary strips using icon circles (`bg-brand-50 border-brand-100 shadow-tile-brand`), section cards and routed contact channel cards with hover lift/shadow/arrow. The Landing hero Watch Demo button opens a full-frame 16:9 Base UI `Dialog` YouTube player (overlay fade/blur, panel fade/zoom/rise, sound-on autoplay on open, circular danger X close button straddling the top-right corner, graceful fallback for an invalid URL).

## 5. Shape, Borders and Elevation

Radii follow the Tailwind defaults the mockups were built with (and are mirrored in `globals.css`/`tokens/radius.ts`):

| Utility        | Value  | Usage in mockups                                                      |
| -------------- | ------ | --------------------------------------------------------------------- |
| `rounded-sm`   | 4 px   | Compact inline elements                                               |
| `rounded-md`   | 6 px   | Code tags, tiny controls                                              |
| `rounded-lg`   | 8 px   | Landing nav CTA, sidebar items, inputs, dashboard "View Details"      |
| `rounded-xl`   | 12 px  | Hero CTAs, icon tiles, map overlays, small widgets                    |
| `rounded-2xl`  | 16 px  | Dashboard cards/chart/table/map cards, landing feature/industry cards |
| `rounded-3xl`  | 24 px  | Large marketing surfaces if needed                                    |
| `rounded-full` | 9999px | Pills, avatars, status dots, icon circles                             |

Elevation tokens (from the mockups):

| Utility             | Value                                | Usage                                   |
| ------------------- | ------------------------------------ | --------------------------------------- |
| `shadow-soft`       | `0 1px 2px rgb(15 23 42 / 0.03)`     | Date pill, compact dashboard controls   |
| `shadow-card`       | `0 2px 10px rgb(15 23 42 / 0.03)`    | Dashboard cards                         |
| `shadow-card-hover` | `0 6px 18px rgb(15 23 42 / 0.05)`    | KPI card hover                          |
| `shadow-nav-active` | `0 4px 12px rgb(22 119 255 / 0.35)`  | Active sidebar item                     |
| `shadow-tile-*`     | `0 4px 12px rgb(<tile> / 0.3)`       | KPI icon tiles (brand/green/purple/red) |
| `shadow-danger`     | `0 4px 12px rgb(220 38 38 / 0.25)`   | Danger outline button hover             |
| `shadow-popover`    | `0 8px 24px rgb(15 23 42 / 0.12)`    | Floating map overlay                    |
| `shadow-action`     | `0 10px 24px rgb(22 101 255 / 0.28)` | Landing primary CTA                     |

Landing primary CTAs use `shadow-action` and the floating hero widgets use `shadow-card`; the remaining landing surfaces use a single border with no wide shadow. Borders use `border-border` (`1px solid #E2E8F0`) or the token opacity variants where the dashboard mockup specifies them.

## 6. Icon System

- One consistent outline icon family (Lucide-style line icons).
- Sizes: 16 px dense tables, 18 px buttons, 20 px navigation, 24 px feature callouts.
- Stroke width 1.75–2 px, rounded caps/joins; monochrome by default with semantic colors only for status.
- Align icons to text baseline; 8 px icon-to-label gap.
- Icon-only buttons require accessible names and tooltips.
- Suggested mappings: snowflake (brand/frozen), dashboard, package (shipments), truck (fleet), calendar/warehouse (bookings/capacity), route/workflow (rescue planner), bell/alert triangle (alerts/cooling failure), chart line (reports), snowflake/thermometer (zones), map pin (location), clipboard/history (audit), search, user.

## 7. Reusable UI Components

Existing token/component sources live under `frontend/src/components/` and `frontend/skill-docs/04-components.md`; reuse before creating new ones. The operations console may reuse generic atoms/molecules/organisms/templates already scaffolded, but only build cold-chain components actually required by the PRD.

### Atoms / basic elements

- `Button`, `Badge`, `Icon`, `Text`, `Spinner`, `Skeleton`, `Divider`, `ProgressBar`, `Link`, `Tooltip`.

### Buttons

- Primary: `bg-brand-600` fill (#1665FF), white label, `hover:bg-brand-700`; landing nav/hero/footer primary CTAs use `LinkButton size="lg"` with `.landing-cta` (`rounded-xl px-6 py-3 text-sm` + `shadow-action`; active press `translateY(1px)`).
- Secondary: white/90 fill, brand blue text, thin blue-tinted border (`border-brand-600/40`), `rounded-xl px-6 py-3 text-sm`, `shadow-sm`; maps "View Details" uses `rounded-lg bg-brand-500 px-3 py-1.5 text-xs shadow-sm`.
- Tertiary/ghost: transparent background, dark label.
- Danger: red fill (`bg-danger`) or outline depending on severity.
- Compact table actions: `size="sm"` (`rounded-lg px-3 py-1.5 text-xs`).
- Visible hover, focus, disabled and loading states; disable while mutation pending.

### Cards and KPI metrics

- White surface on light gray-blue canvas; dashboard cards `rounded-2xl border border-slate-200/70 p-5 shadow-card`; landing industry cards use `rounded-2xl border border-border` with `hover:-translate-y-1 hover:shadow-xl hover:shadow-navy-950/5`, image `group-hover:scale-105` and a circular arrow that fills primary on hover (user-supplied card motif).
- KPI cards: icon tile `h-11 w-11 rounded-xl text-white shadow-tile-*` with 20 px icon, label `text-xs text-slate-500`, value `text-[28px] leading-tight font-bold`, helper `text-xs text-brand-500`, right-aligned meta; `hover:shadow-card-hover`.
- Chart/table/map cards sit in the 12-column grid as spans 3 / 5 / 4 with `rounded-2xl p-5 shadow-card`; table rows use `py-3.5` and `divide-y divide-slate-100`.
- Status pills: `rounded-full px-2.5 py-1 text-2xs font-semibold` with Tailwind tinted surfaces from the mockups (`bg-emerald-50 text-emerald-600`, `bg-amber-50 text-amber-600`, `bg-rose-50 text-rose-600`, `bg-blue-50 text-blue-600`, `bg-slate-100 text-slate-600`).
- Charts use Recharts: temperature donut with `colors.temperature` fills, center total label, visible legend with pallets + percent, and `role="img"` wrapper label.

### Status chips / badges

- Compact pill with pale tinted background and stronger text.
- Always include readable label (`Stable`, `Warning`, `Breach`, `Pending`, `Resolved`, etc.).
- Pair with icon where appropriate.

### Tables

- Header background `#F8FAFC`, header text 11–12 px medium muted navy.
- Row height 52–60 px; subtle horizontal dividers; numeric values right-aligned where useful.
- Consistent status-chip column; wrap/scroll on narrow screens rather than hiding capacity/temperature.
- Loading, empty and error rows/blocks handled explicitly.

### Alerts and banners

- Severity icon + concise title + affected truck/shipment + temperature/time context + clear action.
- Red only for critical; amber for warnings; text conveys severity.

### Forms

- Labels always visible; hint/helper text and error messages tied to controls.
- Required indicators; validation errors shown inline and in a summary where helpful.
- Temperature inputs (°C) and capacity (pallets, positive integers) with clear shared units.
- Idempotency key/booking submission flow shows pending state and conflict errors without faking success.
- Approve/reject actions require explicit confirmation where destructive/irreversible; reject requires a reason.

### Maps

- Maps are optional; if used, keep them visually quiet, blue planned routes, green healthy vehicles, amber warnings, red critical incidents.
- Compact markers with accessible labels/tooltips; always provide a list/table alternative.

### Data visualization

- Restrained palette; blue for neutral capacity/activity, green/amber/red for health.
- Always label units (`pallets`, `slots`, `°C`, `shipments`, `vehicles`).
- Charts include values/labels, not color-only; donut charts need center total or legend.

## 8. Navigation and Page Layouts

Navigation shell (from `dashboard.html`): deep navy `w-[250px]` sidebar (`bg-[#0A1D37]`) with brand mark, section links (`Dashboard`, `Trucks`, `Bookings`, `Emergencies`, `Rescue Operations`, `Audit log`) and the active section highlighted with the `#1677FF`→`#1E88FF` gradient + `shadow-nav-active`. White sticky `h-16` top bar with search, notifications bell and "Operations Team" profile; no authentication UI.

Responsive:

- Mobile `< 640 px`: single column; sidebar becomes drawer; tables scroll or stack.
- Tablet `640–1023 px`: two-column KPI grid; collapsible sidebar; simplified map panel.
- Desktop `1024–1439 px`: full dashboard shell; 2–3 content columns.
- Wide `≥ 1440 px`: four KPI cards; balanced multi-column dashboard.

Page-level layout guidance:

| Screen                | Layout                                                                                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard overview    | KPI row (trucks, available trucks, active bookings, active emergencies, pending rescue plans, capacity/allocated/available pallets) + recent operational summaries; all values from API.                                                        |
| Trucks list           | Header with create action + search/status filter; capacity/temperature/status table; create/edit form in a modal or dedicated page; show allocated/available pallet breakdown.                                                                  |
| Bookings list         | Filter by status/shipment reference; table with booking status, shipment reference, allocations/total; row opens detail; cancel action with confirmation and pending state.                                                                     |
| Booking form          | Shipment fields (reference, capacity (pallets), required temperature range min/max, origin, destination, urgency, deliveryBy) + idempotency key; submit disabled while pending; result shows allocations or plain-language conflict.            |
| Emergency list        | Type/severity/status filters; table with truck, type, severity, status, created time; create button.                                                                                                                                            |
| Emergency create form | Truck selector, type, severity, description, observedTemp; success shows affected cargo.                                                                                                                                                        |
| Emergency detail      | Emergency summary + affected cargo table + rescue plan history + generate plan action; incomplete plans clearly badged.                                                                                                                         |
| Rescue plan detail    | Plan status/version/planner version; eligible candidates with proposed pallets, score breakdown, reasons and visual distinction and an approve/reject decision area; rejected candidates section with reasons; conflict messages refresh state. |
| Audit log             | Filter bar (entity type/id, action, time range) + paginated table showing actor, action, entity, metadata summary, timestamp.                                                                                                                   |

## 9. Loading, Empty, Error and Interaction States

| State            | Treatment                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Loading          | Skeletons for cards/tables or spinner; never blank flash that hides layout.                                       |
| Empty            | `EmptyState` block with concise message and next action (e.g., "No trucks yet" + create action).                  |
| Error            | `ErrorView`/inline alert with plain-language message and retry action; never fake success.                        |
| Pending mutation | Disable submit/approve/reject buttons; show loading indicator; preserve entered form data on error.               |
| Conflict         | Human-readable alert with API message (capacity changed, already processed, idempotency reused) and refresh data. |
| Success          | Update UI only after backend confirmation; refresh affected queries.                                              |

Animations: operations screens keep subtle transitions (hover/focus, skeleton shimmer, drawer). The marketing pages run a calm motion/react system under the shared `MarketingLayout` template: `LazyMotion` (`domAnimation`, strict) + `MotionConfig reducedMotion="user"` + marketing-scoped Lenis. Shared `Reveal`/`RevealItem` molecules orchestrate `whileInView` fade-up reveals once per section with 60–80 ms stagger; `LandingBar` spring-fills capacity bars; `LandingRoutePath` draws the route; `LandingMapMarker` pops pins; `LandingParallax` adds a 0→72 px hero-photo scroll offset; the navbar condenses on scroll and the mobile menu enters/exits through `AnimatePresence`. The hero keeps its paint-time CSS entrance (`.landing-rise`), hero overlay (`.hero-fade`), live dot (`.pulse-dot`), nav underline scale, button colour/press and the industry-card hover motif. The hero Watch Demo button opens a full-frame 16:9 Base UI `Dialog` YouTube player with overlay fade/blur, panel fade/zoom/rise, sound-on autoplay on open, a circular danger X close button half-outside the top-right corner and a graceful fallback for an invalid URL; the iframe mounts only while the dialog is open. Motion uses `transform`/`opacity` (bars `scaleX`), `viewport={{ once: true }}`, and respects `prefers-reduced-motion` (Lenis smoothing, parallax, nav spring and path draws are disabled; motion transforms are suppressed by `MotionConfig`). Content stays visible without JS through the `@media (scripting: none)` fallback, and keyboard focus remains visible and instant after state changes.

## 10. Accessibility Requirements

- WCAG 2.1 AA contrast.
- Semantic HTML: headings, nav, main, buttons, labels, tables.
- Visible keyboard focus on every interactive element; full keyboard operability (including dialogs/drawers with focus management).
- Icon-only buttons have accessible names and tooltips.
- Form inputs have labels and associated error text; `alt` on images.
- Status conveyed by text/icon in addition to color.
- Respect reduced-motion preferences.
- Map or chart information available in a non-visual/list alternative.

## 11. Implementation Guardrails

- Convert the HTML mockups (`landing.html`, `dashboard.html`) to React with their exact button, shadow, spacing and radius classes; design tokens in `frontend/src/styles/globals.css` mirror those values (Poppins in place of the mockups' Inter, Tailwind default radii, mockup shadows, mockup animations).
- Keep design tokens in `frontend/src/styles/tokens/*` and the Tailwind `@theme` block in `globals.css`; style components with Tailwind utilities, never CSS Modules. Mockup-specified arbitrary sizes (`h-[76px]`, `w-[250px]`, `text-[15px]`) and inline-SVG mockup hex attributes are allowed when lifted directly from the HTML.
- Use Recharts (`recharts`) for dashboard charts; the temperature distribution donut also exposes center total and a legend list.
- Build reusable components instead of one-off styling; register component folders in `frontend/skill-docs/04-components.md`.
- Follow layer import direction `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages` and the `@/` alias.
- Use real backend data; show loading/empty/error/success/warning/critical states from real API responses.
- Brand logos, icons and UI mockup screenshots are checked into `frontend/skill-docs/design-system-writer/assets/` (`public/brand/`, `public/icons/`, `website-mockup-images/`) and mirrored under `frontend/public/`; use those supplied files rather than regenerating them.
- Landing motion values live in `globals.css` (`--ease-enter`, `--ease-exit`, `--ease-toggle`, `--dur-micro`, `--dur-short`, `--dur-long`, `--dur-hero`, `--landing-nav-height`) with a typed `src/styles/tokens/motion.ts` mirror (easings, durations, reveal/bar/marker/nav springs) and the shadow token `shadow-action` in `src/styles/tokens/shadow.ts`; keep the two motion mirrors in sync. Use `.landing-container`, `.landing-cta`, `.landing-secondary` and the remaining `.landing-rise`/`.landing-link`/`.pulse-dot` CSS utilities with one primary button recipe, plus the shared `MarketingLayout` template, `Reveal`/`RevealItem` molecules and `MarketingPageHero` organism; landing-only motion primitives stay under `Landing/Parts/` (`LandingBar`, `LandingRoutePath`, `LandingMapMarker`, `LandingParallax`, the `LandingWatchDemo` full-frame autoplay video player and `LandingDemo.Utils` YouTube config). Use `m.*` inside `LazyMotion strict`; never import `motion.*` or `framer-motion` directly. The previous hero keeps `.hero-fade` and `.pulse-dot`; do not remove them.
- Landing photography: the hero uses local `/images/landing-hero-truck.jpg`; the industry cards use three Unsplash photos (medication vials, seafood on ice, market produce) in `LandingIndustries`. The footer closes with a right-aligned project note about real-time visibility, slot allocation and emergency rescue planning instead of photographer credits.
- Review `frontend/skill-docs/13-review-checklist.md` and run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` before considering frontend work done.

---

## Reference: Cold-Chain Design Style Guide

> Archival migrated requirement content so this skill stays self-contained. The primary sections above are authoritative if they differ; where this archival guide conflicts with `landing.html` / `dashboard.html` (font family, radii, shadows, colors), the HTML mockups and primary sections win.

### Cold-Chain Logistics UI Design Style Guide

> Design-system reference for the RajTech cold-chain cargo capacity and emergency re-allocation platform.  
> This guide follows the visual direction of the generated landing-page and operations-dashboard concepts: clean B2B SaaS, white surfaces, deep navy navigation, cool blue accents, and operational data presented with clear hierarchy.

#### 1. Design principles

- **Operational clarity first:** dispatchers should understand capacity, temperature status, and active incidents at a glance.
- **Calm, trustworthy visual language:** use cool neutrals and restrained blue accents rather than decorative gradients everywhere.
- **Status must be explicit:** never rely on color alone; pair status colors with labels and icons.
- **Dense but readable:** dashboards can be information-rich while preserving whitespace, alignment, and legible type.
- **Consistent components:** reuse the same status chips, cards, tables, map markers, and icon sizes across pages.

#### 2. Brand direction

| Attribute            | Direction                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| Product category     | B2B cold-chain logistics and dispatch operations                                               |
| Brand personality    | Reliable, precise, calm, modern, safety-focused                                                |
| Primary visual motif | Snowflake / cold-chain mark                                                                    |
| UI style             | Modern SaaS dashboard, subtle borders, soft elevation, rounded corners                         |
| Logo usage           | Compact symbol + wordmark in the navbar; symbol-only mark for collapsed navigation and favicon |

Suggested wordmark treatment: **ColdChain Pro** (or replace with the final RajTech product name). Use a geometric sans-serif wordmark with medium-to-semibold weight. Keep the snowflake mark simple enough to remain recognizable at 16–24 px.

#### 3. Color tokens

The screenshot direction uses a white canvas, deep navy navigation, and cool blue as the main action color. The values below are implementation-ready starting tokens; tune them against the final screenshot if exact pixel matching is required.

| Token                  | Hex       | Usage                                   |
| ---------------------- | --------- | --------------------------------------- |
| `color.brand.50`       | `#EFF6FF` | Soft blue backgrounds                   |
| `color.brand.100`      | `#DBEAFE` | Selected states, subtle highlights      |
| `color.brand.500`      | `#3B82F6` | Primary accent, links, chart highlights |
| `color.brand.600`      | `#2563EB` | Primary buttons and active controls     |
| `color.brand.700`      | `#1D4ED8` | Hover / pressed primary                 |
| `color.navy.900`       | `#0F172A` | Sidebar, dark navigation                |
| `color.navy.800`       | `#172554` | Dark surface variation                  |
| `color.text.primary`   | `#0F172A` | Main headings and values                |
| `color.text.secondary` | `#64748B` | Supporting text                         |
| `color.text.muted`     | `#94A3B8` | Hints, timestamps, placeholders         |
| `color.surface`        | `#FFFFFF` | Cards and main surfaces                 |
| `color.canvas`         | `#F8FAFC` | Main dashboard background               |
| `color.border`         | `#E2E8F0` | Card and input borders                  |
| `color.success`        | `#16A34A` | Normal / healthy state                  |
| `color.warning`        | `#D97706` | Attention required                      |
| `color.danger`         | `#DC2626` | Temperature breach / cooling failure    |
| `color.info`           | `#0284C7` | Informational status                    |

##### Temperature status mapping

| Status             | Color     | Example label |
| ------------------ | --------- | ------------- |
| In range           | `#16A34A` | Stable        |
| Approaching limit  | `#D97706` | Warning       |
| Out of range       | `#DC2626` | Breach        |
| Sensor unavailable | `#64748B` | No signal     |

Use the same mapping in cards, tables, map markers, alerts, and charts.

#### 4. Typography

Recommended font stack:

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

| Style     |     Size | Weight | Line height | Usage                      |
| --------- | -------: | -----: | ----------: | -------------------------- |
| Display   | 48–56 px |    700 |    1.05–1.1 | Landing hero headline      |
| H1        |    32 px |    700 |         1.2 | Page title                 |
| H2        |    24 px |    650 |         1.3 | Section title              |
| H3        | 18–20 px |    600 |        1.35 | Card title                 |
| Body      | 14–16 px |    400 |         1.5 | Main content               |
| Label     | 12–13 px |    500 |         1.4 | Form labels, table headers |
| Caption   | 11–12 px |    400 |         1.4 | Timestamps and helper text |
| KPI value | 28–32 px |    700 |         1.1 | Dashboard metrics          |

Use sentence case for headings and navigation. Avoid overly small text for critical operational statuses.

#### 5. Layout and spacing

Use a 4 px base spacing scale.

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

##### Dashboard shell

- Sidebar: 240–256 px expanded; 72–80 px collapsed.
- Top bar: 64–72 px high.
- Main content: 24–32 px outer padding.
- KPI grid: 4 columns on wide desktop, 2 on tablet, 1 on mobile.
- Content grid: use a 12-column layout or equivalent CSS grid.
- Cards: 16–24 px internal padding.
- Keep tables and map panels aligned to a shared grid.

##### Landing page

- Center content in a max-width container around 1200–1280 px.
- Navbar height: 72–80 px.
- Hero: two-column composition on desktop, stacked on mobile.
- Use generous vertical spacing between hero, feature overview, fleet/map preview, industries, and CTA sections.

#### 6. Shape, borders, and elevation

| Token            | Value                | Usage                            |
| ---------------- | -------------------- | -------------------------------- |
| `radius.sm`      | 6 px                 | Inputs, compact chips            |
| `radius.md`      | 10 px                | Buttons, small panels            |
| `radius.lg`      | 14 px                | Dashboard cards                  |
| `radius.xl`      | 20 px                | Hero panels, large feature cards |
| `radius.full`    | 9999 px              | Pills and avatars                |
| `border.default` | 1 px solid `#E2E8F0` | Cards and controls               |

Prefer subtle shadows. Most dashboard cards should use a border with a very light shadow, not a heavy floating effect.

```css
:root {
  --shadow-card: 0 1px 2px rgb(15 23 42 / 0.04), 0 4px 12px rgb(15 23 42 / 0.04);
  --shadow-popover: 0 12px 32px rgb(15 23 42 / 0.14);
}
```

#### 7. Logo and icon system

##### Primary brand mark

The visual direction uses a small snowflake / cold-chain symbol beside the wordmark.

Recommended logo variants:

1. **Horizontal:** symbol + product wordmark for the public navbar.
2. **Symbol-only:** sidebar collapsed state, app icon, and favicon.
3. **Monochrome:** white mark for dark navy surfaces.
4. **Single-color:** navy or blue mark for light backgrounds.

Keep the symbol optically centered with the wordmark. Provide clear space around the mark equal to at least one quarter of its height. Do not stretch, rotate, add shadows, or place it inside an extra decorative container unless the app icon specifically needs a background.

##### UI icon guidelines

- Use one consistent outline icon family throughout the product (Lucide-style line icons are a good fit).
- Standard sizes: 16 px for dense tables, 18 px for buttons, 20 px for navigation, 24 px for feature callouts.
- Standard stroke width: 1.75–2 px.
- Use rounded line caps and joins.
- Keep icons monochrome by default; use semantic colors only for status or alert meaning.
- Align icons to the text baseline and keep a consistent 8 px icon-to-label gap.

##### Suggested icon mapping

| UI area             | Icon concept               |
| ------------------- | -------------------------- |
| Brand               | Snowflake                  |
| Dashboard           | Layout dashboard           |
| Shipments           | Package / boxes            |
| Fleet               | Truck                      |
| Bookings / capacity | Calendar check / warehouse |
| Rescue planner      | Route / workflow           |
| Alerts              | Bell / triangle alert      |
| Reports             | Chart line                 |
| Settings            | Settings                   |
| Frozen cargo        | Snowflake                  |
| Chilled cargo       | Thermometer snowflake      |
| Temperature breach  | Thermometer warning        |
| Cooling failure     | Fan / alert triangle       |
| Location            | Map pin                    |
| Audit trail         | Clipboard list / history   |
| Search              | Search                     |
| Notifications       | Bell                       |
| User profile        | Circle user                |

> The table defines icon concepts; use the supplied SVG files in `frontend/skill-docs/design-system-writer/assets/public/icons/` (mirrored under `frontend/public/icons/`) rather than regenerating artwork.

#### 8. Component styling

##### Buttons

- Primary: brand blue fill, white label, 10 px radius.
- Secondary: white fill, brand blue text, thin blue-tinted border.
- Tertiary: transparent background, brand blue text.
- Danger: red fill or red outline depending on action severity.
- Height: 40–44 px for standard actions; 32–36 px for compact table actions.
- Use visible hover, focus, disabled, and loading states.

##### Cards

- White surface on a light gray-blue canvas.
- 1 px cool-gray border.
- 14 px radius.
- 20–24 px padding.
- Card title and helper text at the top; key value or content below.

##### Status chips

Use compact pill badges with a pale tinted background and stronger text. Always include a readable label such as `Stable`, `Warning`, `Breach`, `Pending`, or `Resolved`.

##### Tables

- Header background: `#F8FAFC`.
- Header text: 11–12 px, medium weight, muted navy.
- Row height: 52–60 px.
- Use subtle horizontal dividers.
- Keep numeric values right-aligned where useful.
- Place status chips in a consistent column.

##### Alerts

- Show severity icon, concise title, affected truck or shipment, temperature / time context, and a clear action.
- Use red only for critical incidents; use amber for warnings.
- Do not communicate severity by color alone.

##### Maps

- Keep the map visually quiet so routes and incidents stand out.
- Use blue for planned routes, green for healthy vehicles, amber for warnings, and red for critical incidents.
- Use compact markers with a visible status label or accessible tooltip.
- Provide a list/table alternative to map-only information.

#### 9. Data visualization

- Use a restrained palette and avoid using many unrelated colors in one chart.
- Use blue for neutral capacity and activity series.
- Use green/amber/red for operational health states.
- Always label units: pallets, slots, °C, shipments, or vehicles.
- Donut charts should have a clear center total or a nearby legend.
- Avoid relying on color alone; pair chart segments with labels and values.

#### 10. Responsive behavior

| Breakpoint |        Width | Behavior                                                                          |
| ---------- | -----------: | --------------------------------------------------------------------------------- |
| Mobile     |     < 640 px | Single-column layout; sidebar becomes drawer; tables become scrollable or stacked |
| Tablet     |  640–1023 px | Two-column KPI grid; collapsible sidebar; simplified map panel                    |
| Desktop    | 1024–1439 px | Full dashboard shell; 2–3 content columns                                         |
| Wide       |    ≥ 1440 px | Four KPI cards; balanced multi-column dashboard                                   |

Preserve critical alerts and booking actions at every breakpoint. Do not hide temperature status or available capacity on mobile.

#### 11. Accessibility

- Meet WCAG 2.1 AA contrast targets.
- Provide keyboard focus indicators on all interactive elements.
- Give icon-only buttons accessible names and tooltips.
- Use semantic headings, buttons, labels, and table markup.
- Pair status color with text and/or an icon.
- Respect reduced-motion preferences.
- Ensure map information is also available in a non-map format.

#### 12. Suggested CSS custom properties

```css
:root {
  --color-brand-50: #eff6ff;
  --color-brand-100: #dbeafe;
  --color-brand-500: #3b82f6;
  --color-brand-600: #2563eb;
  --color-brand-700: #1d4ed8;

  --color-navy-900: #0f172a;
  --color-navy-800: #172554;

  --color-text-primary: #0f172a;
  --color-text-secondary: #64748b;
  --color-text-muted: #94a3b8;

  --color-surface: #ffffff;
  --color-canvas: #f8fafc;
  --color-border: #e2e8f0;

  --color-success: #16a34a;
  --color-warning: #d97706;
  --color-danger: #dc2626;
  --color-info: #0284c7;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 20px;
  --radius-full: 9999px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;

  --shadow-card: 0 1px 2px rgb(15 23 42 / 0.04), 0 4px 12px rgb(15 23 42 / 0.04);
}
```

#### 13. Implementation notes for the project

- Keep design tokens in one shared theme file.
- Build reusable `Button`, `Card`, `Badge`, `IconButton`, `DataTable`, `MetricCard`, and `AlertBanner` components.
- Use a single icon package or a curated local SVG set; do not mix filled and outline icon styles.
- Keep operational state colors centralized so the booking flow, rescue planner, and alerts use identical meanings.
- Use real data states in the UI: loading, empty, error, success, warning, and critical.
- For the rescue planner, visually distinguish **recommended**, **eligible**, **requires approval**, and **blocked** options.

#### 14. Asset extraction status (superseded)

The assets have been supplied and are checked into `frontend/skill-docs/design-system-writer/assets/` (brand SVGs, 11 icons, and 3 UI mockup screenshots) and mirrored to `frontend/public/`. The original source note below is retained for traceability; use the supplied files as the source of truth.

The exact navbar logo and individual SVG icons cannot be reliably extracted from a textual description or a flattened preview without the original image files. The supplied files use this naming layout:

```text
public/
  brand/
    coldchain-logo.svg
    coldchain-mark.svg
    coldchain-logo-white.svg
  icons/
    dashboard.svg
    shipments.svg
    truck.svg
    bookings.svg
    rescue-planner.svg
    alerts.svg
    reports.svg
    settings.svg
    snowflake.svg
    temperature-warning.svg
    map-pin.svg
```

---

## Reference: Landing Page Content & Copy

> Archival migrated requirement content so this skill stays self-contained. The primary sections above are authoritative if they differ; where this archival guide conflicts with `landing.html` / `dashboard.html` (font family, radii, shadows, colors), the HTML mockups and primary sections win.

### ColdChain Pro — Landing Page Content & Copy Extraction

Extracted from the three ColdChain Pro / ColdChain Logistics Platform UI mockups to support web development and content integration.

---

#### 1. Navigation Bar (Header)

- **Brand Name:** ColdChain Pro / ColdChain
- **Tagline (Variant):** Safe Cargo. Healthy Tomorrow.
- **Navigation Links:**
  - Home
  - Features
  - How It Works
  - Pricing
  - About / Contact
- **Action Buttons:**
  - `Sign In` / `Login` (Secondary / Ghost)
  - `Get Started` (Primary CTA)

---

#### 2. Hero Section

- **Badge / Eyebrow:**
  - `B2B Cold-Chain Logistics Platform`
  - `REAL-TIME COLD CHAIN LOGISTICS`
- **Main Headlines (H1):**
  - _Primary:_ **Smarter Capacity. Safer Deliveries.**
  - _Variant:_ **Smart Capacity. Safer Cargo. Real-Time Cold Chain.**
  - _Variant:_ **Smart Capacity. Safe Deliveries.**
- **Subheadline / Description:**
  - _Option A:_ Real-time pallet slot booking, dynamic truck allocation, and instant rescue re-allocation for temperature-sensitive cargo. Zero spoilage. Maximum reliability.
  - _Option B:_ Book temperature-controlled pallet slots, optimize truck capacity, and get instant rescue support when it matters most.
  - _Option C:_ The B2B cold-chain cargo capacity and emergency re-allocation platform for pharmaceutical, seafood and perishable food suppliers. Book temperature-controlled pallet slots, optimize truck capacity, and get instant rescue transfers when it matters most.
- **Hero CTAs:**
  - **Primary Button:** `Get Started` / `Start Booking →`
  - **Secondary Button:** `Learn More` / `Watch Demo`
- **Floating Hero UI Widgets / Badges:**
  - **Temperature Status Card:** `2–8°C` (Chilled Cargo) / `-20°C / 2–8°C` (Multiple Zones) — Status: `On Track` / `Live Tracking: On Time`
  - **Live Fleet Widget:** `12 Active Trucks`
    - `Truck #T-001` — `-20°C (Frozen)` — `78%` capacity
    - `Truck #T-002` — `2–8°C (Chilled)` — `62%` capacity
    - `Truck #T-003` — `2–8°C (Chilled)` — `45%` capacity
  - **Disruption Alert Overlay:**
    - _Title:_ `Disruption Detected`
    - _Subtitle:_ `Cooling unit failure`
    - _Action:_ `Find Rescue Truck`

---

#### 3. Core Features Section (`Key Features`)

- **Section Heading:** Key Features
- **Section Subheading:** Everything you need for a reliable cold chain.
- **Feature Cards:**
  1. **Real-time Slot Allocation / Dynamic Slot Allocation**
     - _Description:_ Book individual pallet slots across active trucks, not full truck rentals.
  2. **Emergency Re-allocation / Instant Disruption Recovery**
     - _Description:_ Auto rescue transfers and AI-assisted rescue planning when trucks fail, lose cooling, or face route disruptions.
  3. **Zero Spoilage / Zero-Spillage Guarantee**
     - _Description:_ Temperature monitoring, strict guarantees, and atomic booking with rollback to prevent overselling and partial shipments.
  4. **B2B Focused / Full Visibility & Sub-minute Response**
     - _Description:_ Built for pharma, seafood, and perishable suppliers with real-time tracking, temperature monitoring, and instant alerts at every step.

---

#### 4. Real-Time Visibility Showcase Section

- **Eyebrow:** `REAL-TIME VISIBILITY`
- **Heading:** **Track. Allocate. Rescue.**
- **Description:** See live truck locations, temperature status and available capacity. Get instant alerts and let our AI-powered planner find the best rescue options when needed.
- **Link CTA:** `Explore Dashboard →`
- **Live Fleet Preview Items:**
  - `Truck T-001` | `2–8°C` | `12/16 pallets` | Status: `Online`
  - `Truck T-002` | `-20°C` | `8/12 pallets` | Status: `Online`
  - `Truck T-003` | `2–8°C` | `6/10 pallets` | Status: `Online`
  - `Truck T-004` | `-20°C` | `4/8 pallets` | Status: `At Risk`

---

#### 5. Supported Industries (`Trusted by Industry Leaders`)

- **Section Heading:** Trusted by Industry Leaders / Supported Industries
- **Section Subheading:** Trusted by businesses that can't afford to lose time or product quality.
- **Industry Verticals:**
  1. **Pharmaceuticals** — _Vaccines, biologics, critical medicines_
  2. **Seafood Exporters** — _Fresh, frozen and live seafood_
  3. **Food Suppliers / Perishable Foods** — _Fruits, vegetables, dairy and more_

---

#### 6. Bottom Call-To-Action (CTA) Banner

- **Brand Motto (Footer Left):** ColdChain Pro — _Your cold chain, our priority._ / _Temperature Controlled. Always._
- **Heading:** **Ready to optimize your cold chain?**
- **Description:** Join leading businesses that trust us for reliable, real-time cold-chain logistics and start booking temperature-controlled pallet slots today.
- **CTA Button:** `Get Started` / `Get Started Now`

---

#### 7. Footer

- **Copyright:** `© 2026 ColdChain Pro. All rights reserved.`
- **Legal & Support Links:** `Privacy` | `Terms` | `Contact`

# Cold-Chain Logistics UI Design Style Guide

> Design-system reference for the RajTech cold-chain cargo capacity and emergency re-allocation platform.  
> This guide follows the visual direction of the generated landing-page and operations-dashboard concepts: clean B2B SaaS, white surfaces, deep navy navigation, cool blue accents, and operational data presented with clear hierarchy.

## 1. Design principles

- **Operational clarity first:** dispatchers should understand capacity, temperature status, and active incidents at a glance.
- **Calm, trustworthy visual language:** use cool neutrals and restrained blue accents rather than decorative gradients everywhere.
- **Status must be explicit:** never rely on color alone; pair status colors with labels and icons.
- **Dense but readable:** dashboards can be information-rich while preserving whitespace, alignment, and legible type.
- **Consistent components:** reuse the same status chips, cards, tables, map markers, and icon sizes across pages.

## 2. Brand direction

| Attribute            | Direction                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| Product category     | B2B cold-chain logistics and dispatch operations                                               |
| Brand personality    | Reliable, precise, calm, modern, safety-focused                                                |
| Primary visual motif | Snowflake / cold-chain mark                                                                    |
| UI style             | Modern SaaS dashboard, subtle borders, soft elevation, rounded corners                         |
| Logo usage           | Compact symbol + wordmark in the navbar; symbol-only mark for collapsed navigation and favicon |

Suggested wordmark treatment: **ColdChain Pro** (or replace with the final RajTech product name). Use a geometric sans-serif wordmark with medium-to-semibold weight. Keep the snowflake mark simple enough to remain recognizable at 16–24 px.

## 3. Color tokens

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

### Temperature status mapping

| Status             | Color     | Example label |
| ------------------ | --------- | ------------- |
| In range           | `#16A34A` | Stable        |
| Approaching limit  | `#D97706` | Warning       |
| Out of range       | `#DC2626` | Breach        |
| Sensor unavailable | `#64748B` | No signal     |

Use the same mapping in cards, tables, map markers, alerts, and charts.

## 4. Typography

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

## 5. Layout and spacing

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

### Dashboard shell

- Sidebar: 240–256 px expanded; 72–80 px collapsed.
- Top bar: 64–72 px high.
- Main content: 24–32 px outer padding.
- KPI grid: 4 columns on wide desktop, 2 on tablet, 1 on mobile.
- Content grid: use a 12-column layout or equivalent CSS grid.
- Cards: 16–24 px internal padding.
- Keep tables and map panels aligned to a shared grid.

### Landing page

- Center content in a max-width container around 1200–1280 px.
- Navbar height: 72–80 px.
- Hero: two-column composition on desktop, stacked on mobile.
- Use generous vertical spacing between hero, feature overview, fleet/map preview, industries, and CTA sections.

## 6. Shape, borders, and elevation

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

## 7. Logo and icon system

### Primary brand mark

The visual direction uses a small snowflake / cold-chain symbol beside the wordmark.

Recommended logo variants:

1. **Horizontal:** symbol + product wordmark for the public navbar.
2. **Symbol-only:** sidebar collapsed state, app icon, and favicon.
3. **Monochrome:** white mark for dark navy surfaces.
4. **Single-color:** navy or blue mark for light backgrounds.

Keep the symbol optically centered with the wordmark. Provide clear space around the mark equal to at least one quarter of its height. Do not stretch, rotate, add shadows, or place it inside an extra decorative container unless the app icon specifically needs a background.

### UI icon guidelines

- Use one consistent outline icon family throughout the product (Lucide-style line icons are a good fit).
- Standard sizes: 16 px for dense tables, 18 px for buttons, 20 px for navigation, 24 px for feature callouts.
- Standard stroke width: 1.75–2 px.
- Use rounded line caps and joins.
- Keep icons monochrome by default; use semantic colors only for status or alert meaning.
- Align icons to the text baseline and keep a consistent 8 px icon-to-label gap.

### Suggested icon mapping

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

> The table defines icon concepts, not extracted artwork. Use the exact SVG files from the original screenshots once those source images are supplied.

## 8. Component styling

### Buttons

- Primary: brand blue fill, white label, 10 px radius.
- Secondary: white fill, navy text, subtle border.
- Tertiary: transparent background, brand blue text.
- Danger: red fill or red outline depending on action severity.
- Height: 40–44 px for standard actions; 32–36 px for compact table actions.
- Use visible hover, focus, disabled, and loading states.

### Cards

- White surface on a light gray-blue canvas.
- 1 px cool-gray border.
- 14 px radius.
- 20–24 px padding.
- Card title and helper text at the top; key value or content below.

### Status chips

Use compact pill badges with a pale tinted background and stronger text. Always include a readable label such as `Stable`, `Warning`, `Breach`, `Pending`, or `Resolved`.

### Tables

- Header background: `#F8FAFC`.
- Header text: 11–12 px, medium weight, muted navy.
- Row height: 52–60 px.
- Use subtle horizontal dividers.
- Keep numeric values right-aligned where useful.
- Place status chips in a consistent column.

### Alerts

- Show severity icon, concise title, affected truck or shipment, temperature / time context, and a clear action.
- Use red only for critical incidents; use amber for warnings.
- Do not communicate severity by color alone.

### Maps

- Keep the map visually quiet so routes and incidents stand out.
- Use blue for planned routes, green for healthy vehicles, amber for warnings, and red for critical incidents.
- Use compact markers with a visible status label or accessible tooltip.
- Provide a list/table alternative to map-only information.

## 9. Data visualization

- Use a restrained palette and avoid using many unrelated colors in one chart.
- Use blue for neutral capacity and activity series.
- Use green/amber/red for operational health states.
- Always label units: pallets, slots, °C, shipments, or vehicles.
- Donut charts should have a clear center total or a nearby legend.
- Avoid relying on color alone; pair chart segments with labels and values.

## 10. Responsive behavior

| Breakpoint |        Width | Behavior                                                                          |
| ---------- | -----------: | --------------------------------------------------------------------------------- |
| Mobile     |     < 640 px | Single-column layout; sidebar becomes drawer; tables become scrollable or stacked |
| Tablet     |  640–1023 px | Two-column KPI grid; collapsible sidebar; simplified map panel                    |
| Desktop    | 1024–1439 px | Full dashboard shell; 2–3 content columns                                         |
| Wide       |    ≥ 1440 px | Four KPI cards; balanced multi-column dashboard                                   |

Preserve critical alerts and booking actions at every breakpoint. Do not hide temperature status or available capacity on mobile.

## 11. Accessibility

- Meet WCAG 2.1 AA contrast targets.
- Provide keyboard focus indicators on all interactive elements.
- Give icon-only buttons accessible names and tooltips.
- Use semantic headings, buttons, labels, and table markup.
- Pair status color with text and/or an icon.
- Respect reduced-motion preferences.
- Ensure map information is also available in a non-map format.

## 12. Suggested CSS custom properties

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

## 13. Implementation notes for the project

- Keep design tokens in one shared theme file.
- Build reusable `Button`, `Card`, `Badge`, `IconButton`, `DataTable`, `MetricCard`, and `AlertBanner` components.
- Use a single icon package or a curated local SVG set; do not mix filled and outline icon styles.
- Keep operational state colors centralized so the booking flow, rescue planner, and alerts use identical meanings.
- Use real data states in the UI: loading, empty, error, success, warning, and critical.
- For the rescue planner, visually distinguish **recommended**, **eligible**, **requires approval**, and **blocked** options.

## 14. Asset extraction status

This Markdown guide is a design-system specification based on the screenshot descriptions and visual direction. It is **not** a pixel-exact measurement of the generated screenshots.

The exact navbar logo and individual SVG icons cannot be reliably extracted from a textual description or a flattened preview without the original image files. Upload the landing-page and dashboard screenshots (preferably the original, highest-resolution images). From those, the logo and visible icons can be traced/rebuilt as individual SVG assets and named consistently, for example:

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

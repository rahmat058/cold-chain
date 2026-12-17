# Component registry

Every component folder is one row. A new folder without a row fails review (see `frontend/skill-docs/13-review-checklist.md`).

## Existing components

| Layer     | Name       | Purpose                                                                                   | Path                                    | Status |
| --------- | ---------- | ----------------------------------------------------------------------------------------- | --------------------------------------- | ------ |
| atoms     | Button     | single click action with primary/secondary/danger variants, sm/md/lg sizes, pending state | `components/atoms/Button`               | built  |
| atoms     | LinkButton | navigation action matching the Button variants and sizes (Next.js `Link`)                 | `components/atoms/LinkButton`           | built  |
| atoms     | Badge      | compact status label with neutral/success/warning/danger/info tones                       | `components/atoms/Badge`                | built  |
| atoms     | Icon       | one outline icon set used by navigation, dashboard cards and controls                     | `components/atoms/Icon`                 | built  |
| molecules | RouteMap   | accessible stylized route map with marker tones and a screen-reader list alternative      | `components/molecules/RouteMap`         | built  |
| templates | MainLayout | operations shell: navy sidebar, search top bar, status card and content slot              | `components/templates/MainLayout`       | built  |
| pages     | Landing    | marketing landing page with hero, features, live fleet preview, industries and CTA        | `components/pages/marketing/Landing`    | built  |
| pages     | Dashboard  | operations overview KPIs, charts, fleet map, live shipments and alerts from the API       | `components/pages/operations/Dashboard` | built  |

## Planned reusable components

Create these only when their screen needs them; reuse existing atoms and layers first per `frontend/skill-docs/design-system-writer/DESIGN.md` — `7. Reusable UI Components`.

| Layer     | Names                                                                                 | Purpose                                                    |
| --------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| atoms     | Text, Heading, Chip, Spinner, Skeleton, Divider, ProgressBar, Link, Tooltip           | basic visual units and status indicators                   |
| atoms     | IconButton                                                                            | icon-only action with accessible name and tooltip          |
| molecules | Input, Textarea, Select, FormField, SearchBox, AlertBanner, Toast, Pagination, TabBar | form controls, messages and list controls                  |
| molecules | Card, MetricCard                                                                      | surface container and KPI card (label, value, unit, state) |
| organisms | DataTable, KpiRow, TruckTable, BookingTable, EmergencyTable, AuditLogTable            | data presentation per screen                               |
| organisms | TruckForm, BookingForm, EmergencyForm, RescueCandidateList                            | ColdChain workflows and forms                              |
| templates | Modal, Drawer, ErrorView, EmptyState, ConfirmDialog, ErrorBoundary                    | shell, dialog and state blocks                             |

## Operations screens

| Layer | Name             | Route                          | Component folder              | Layout     | Status       |
| ----- | ---------------- | ------------------------------ | ----------------------------- | ---------- | ------------ |
| pages | Landing          | `/`                            | `marketing/Landing`           | none       | built        |
| pages | Dashboard        | `/dashboard`                   | `operations/Dashboard`        | MainLayout | built (live) |
| pages | Trucks           | `/trucks`                      | `operations/Trucks`           | MainLayout | planned      |
| pages | Bookings         | `/bookings`                    | `operations/Bookings`         | MainLayout | planned      |
| pages | Emergencies      | `/emergencies`                 | `operations/Emergencies`      | MainLayout | planned      |
| pages | EmergencyDetail  | `/emergencies/[emergencyId]`   | `operations/EmergencyDetail`  | MainLayout | planned      |
| pages | RescuePlanDetail | `/rescue-plans/[rescuePlanId]` | `operations/RescuePlanDetail` | MainLayout | planned      |
| pages | AuditLog         | `/audit-logs`                  | `operations/AuditLog`         | MainLayout | planned      |

No login/signup/auth screens exist; authentication is out of scope.

## Component guardrails

- Check this registry first; reuse an existing atom/molecule/organism before creating a new one.
- Every component folder has `index.ts`, `X.Component.tsx` (or `X.Layout.tsx` for pages), `X.Types.ts`, `X.Tests.ts`. No separate CSS Module or stylesheet file.
- Style with Tailwind CSS utility classes mapped from design-token theme variables (`@theme` in `src/styles/globals.css`); no arbitrary hex colors or magic spacing. Use `cn()` from `@/utils/ClassNames.Utils` for conditional/merged classes. Follow `frontend/skill-docs/03-design-tokens.md` and `frontend/skill-docs/design-system-writer/DESIGN.md`.
- Status must include a label and/or icon in addition to color; use the temperature/operational status mapping.
- Components never call HTTP directly and never hold mock objects; data enters through page/domain services.
- Every data view handles loading, empty, error, pending, conflict and filled states; buttons disable while requests are pending.
- Accessibility: semantic markup, visible focus, labels, `alt` on images, accessible names on icon-only buttons, keyboard-operable dialogs.
- Add the component row here and update `frontend/skill-docs/06-services.md` / `frontend/skill-docs/11-roadmap.md` in the same change.
- Use `frontend/skill-docs/templates/` when creating a new file set. See `frontend/skill-docs/02-folder-structure.md` for folder placement.

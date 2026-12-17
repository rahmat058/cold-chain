# Component registry

Every component folder is one row. A new folder without a row fails review (see `frontend/skill-docs/13-review-checklist.md`).

## Existing components

| Layer     | Name             | Purpose                                                                                                                       | Path                                           | Status |
| --------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------ |
| atoms     | Button           | single click action with primary/secondary/danger variants and sm/md/lg sizes matching the mockups                            | `components/atoms/Button`                      | built  |
| atoms     | LinkButton       | navigation action matching the Button variants and sizes (Next.js `Link`)                                                     | `components/atoms/LinkButton`                  | built  |
| atoms     | Badge            | compact status pill with neutral/success/warning/danger/info tones                                                            | `components/atoms/Badge`                       | built  |
| atoms     | Icon             | lucide-react icon mapping used by navigation, dashboard cards and controls                                                    | `components/atoms/Icon`                        | built  |
| atoms     | Input            | form text/number/date input matching the mockup focus ring and invalid state                                                  | `components/atoms/Input`                       | built  |
| atoms     | Select           | accessible Radix dropdown with styled trigger, portal menu and keyboard support                                               | `components/atoms/Select`                      | built  |
| atoms     | Textarea         | multi-line form input matching the mockup form controls                                                                       | `components/atoms/Textarea`                    | built  |
| molecules | FormField        | accessible label + hint + error wrapper for form controls                                                                     | `components/molecules/FormField`               | built  |
| molecules | StateBlock       | loading / empty / error-with-retry block shared by data screens                                                               | `components/molecules/StateBlock`              | built  |
| molecules | RouteMap         | accessible stylized route map with marker tones and a screen-reader list alternative                                          | `components/molecules/RouteMap`                | built  |
| templates | MainLayout       | operations shell: navy sidebar with route links, desktop collapse toggle, mobile drawer, status card, search top bar and slot | `components/templates/MainLayout`              | built  |
| templates | Modal            | accessible centered dialog with focus trap, Escape/backdrop close, scrollable body and title bar                              | `components/templates/Modal`                   | built  |
| pages     | Landing          | marketing landing page converted from `landing.html`: nav, hero widgets, features, visibility, industries, leaders, footer    | `components/pages/marketing/Landing`           | built  |
| pages     | Dashboard        | operations overview converted from `dashboard.html`: KPIs, Recharts donut, shipments, fleet map                               | `components/pages/operations/Dashboard`        | built  |
| pages     | Trucks           | fleet table with search/status filters, pagination and create/edit form                                                       | `components/pages/operations/Trucks`           | built  |
| pages     | Bookings         | bookings table with filters, cancel confirmation and idempotent booking form                                                  | `components/pages/operations/Bookings`         | built  |
| pages     | Emergencies      | emergencies table with filters, pagination and report form                                                                    | `components/pages/operations/Emergencies`      | built  |
| pages     | EmergencyDetail  | emergency summary, affected cargo, rescue plan history and generate-plan action                                               | `components/pages/operations/EmergencyDetail`  | built  |
| pages     | RescuePlans      | rescue operations list aggregating plans across emergencies                                                                   | `components/pages/operations/RescuePlans`      | built  |
| pages     | RescuePlanDetail | plan candidates, rejected candidates, limitations, allocations and approve/reject decision area                               | `components/pages/operations/RescuePlanDetail` | built  |
| pages     | AuditLog         | audit filter bar and paginated audit table                                                                                    | `components/pages/operations/AuditLog`         | built  |

## Planned reusable components

Create these only when their screen needs them; reuse existing atoms and layers first per `frontend/skill-docs/design-system-writer/DESIGN.md` — `7. Reusable UI Components`.

| Layer     | Names                                                              | Purpose                                                                               |
| --------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| atoms     | Spinner, Skeleton, Divider, ProgressBar, Tooltip                   | basic visual units and loading indicators                                             |
| atoms     | IconButton                                                         | icon-only action with accessible name and tooltip                                     |
| molecules | AlertBanner, Toast, Pagination, TabBar                             | messages and shared list controls (screens currently inline pagination/notice markup) |
| molecules | Card, MetricCard                                                   | surface container and KPI card if reused beyond pages                                 |
| organisms | DataTable, TruckTable, BookingTable, EmergencyTable, AuditLogTable | data presentation if shared across screens                                            |
| organisms | TruckForm, BookingForm, EmergencyForm, RescueCandidateList         | workflows currently live in page `Parts/`                                             |
| templates | Drawer, ErrorView, ConfirmDialog, ErrorBoundary                    | dialog and shell state blocks                                                         |

## Operations screens

| Layer | Name             | Route                          | Component folder              | Layout     | Status       |
| ----- | ---------------- | ------------------------------ | ----------------------------- | ---------- | ------------ |
| pages | Landing          | `/`                            | `marketing/Landing`           | none       | built        |
| pages | Dashboard        | `/dashboard`                   | `operations/Dashboard`        | MainLayout | built (live) |
| pages | Trucks           | `/trucks`                      | `operations/Trucks`           | MainLayout | built        |
| pages | Bookings         | `/bookings`                    | `operations/Bookings`         | MainLayout | built        |
| pages | Emergencies      | `/emergencies`                 | `operations/Emergencies`      | MainLayout | built        |
| pages | EmergencyDetail  | `/emergencies/[emergencyId]`   | `operations/EmergencyDetail`  | MainLayout | built        |
| pages | RescuePlans      | `/rescue-plans`                | `operations/RescuePlans`      | MainLayout | built        |
| pages | RescuePlanDetail | `/rescue-plans/[rescuePlanId]` | `operations/RescuePlanDetail` | MainLayout | built        |
| pages | AuditLog         | `/audit-logs`                  | `operations/AuditLog`         | MainLayout | built        |

No login/signup/auth screens exist; authentication is out of scope.

## Component guardrails

- Check this registry first; reuse an existing atom/molecule/organism before creating a new one.
- Every component folder has `index.ts`, `X.Component.tsx` (or `X.Layout.tsx` for pages), `X.Types.ts`, `X.Tests.ts`. No separate CSS Module or stylesheet file.
- Style with Tailwind CSS utility classes matching `landing.html` / `dashboard.html` and `frontend/skill-docs/03-design-tokens.md`; use tokens for brand/status colors, radii and shadows, and use `cn()` from `@/utils/ClassNames.Utils` for conditional/merged classes.
- Status must include a label and/or icon in addition to color; use the temperature/operational status mapping.
- Components never call HTTP directly and never hold mock objects; data enters through page/domain services.
- Every data view handles loading, empty, error, pending, conflict and filled states; buttons disable while requests are pending.
- Accessibility: semantic markup, visible focus, labels, `alt` on images, accessible names on icon-only buttons, keyboard-operable dialogs.
- Forms use `react-hook-form` with `@hookform/resolvers/zod` and Zod schemas; generic icons use `lucide-react` through the `Icon` atom.
- Add the component row here and update `frontend/skill-docs/06-services.md` / `frontend/skill-docs/11-roadmap.md` in the same change.
- Use `frontend/skill-docs/templates/` when creating a new file set. See `frontend/skill-docs/02-folder-structure.md` for folder placement.

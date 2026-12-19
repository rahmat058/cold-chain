# Component registry

Every component folder is one row. A new folder without a row fails review (see `frontend/skill-docs/13-review-checklist.md`).

## Existing components

| Layer     | Name             | Purpose                                                                                                                                            | Path                                           | Status |
| --------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------ |
| atoms     | Alert            | shadcn alert with default/destructive variants, title, description and action slots using design tokens                                            | `components/atoms/Alert`                       | built  |
| atoms     | Avatar           | shadcn Base UI avatar with image, fallback, badge and group primitives                                                                             | `components/atoms/Avatar`                      | built  |
| atoms     | Badge            | compact status pill with neutral/success/warning/danger/info tones plus shadcn variant classes                                                     | `components/atoms/Badge`                       | built  |
| atoms     | Breadcrumb       | shadcn Base UI breadcrumb primitives (list, item, link, page, separator, ellipsis) with design tokens and the shared Icon atom                     | `components/atoms/Breadcrumb`                  | built  |
| atoms     | Button           | shadcn Base UI button with cva variants (default/outline/secondary/ghost/destructive/destructive-text/link) and token styles                       | `components/atoms/Button`                      | built  |
| atoms     | Checkbox         | shadcn Base UI checkbox with token check indicator and invalid state                                                                               | `components/atoms/Checkbox`                    | built  |
| atoms     | Icon             | lucide-react icon mapping used by navigation, dashboard cards and shadcn controls                                                                  | `components/atoms/Icon`                        | built  |
| atoms     | Input            | shadcn Base UI input with token focus ring and invalid state                                                                                       | `components/atoms/Input`                       | built  |
| atoms     | Label            | shadcn form label with token styling and disabled states                                                                                           | `components/atoms/Label`                       | built  |
| atoms     | LinkButton       | navigation action matching the Button variants and sizes (Next.js `Link`)                                                                          | `components/atoms/LinkButton`                  | built  |
| atoms     | Pagination       | shadcn pagination navigation, content, item, link, previous, next and ellipsis controls with token styles                                          | `components/atoms/Pagination`                  | built  |
| atoms     | Progress         | shadcn Base UI progress primitives (root, track, indicator, label, value) with token colors                                                        | `components/atoms/Progress`                    | built  |
| atoms     | Select           | shadcn Base UI select primitives with an options-driven wrapper, trigger, portal menu and keyboard support                                         | `components/atoms/Select`                      | built  |
| atoms     | Separator        | shadcn Base UI separator with horizontal/vertical token styling                                                                                    | `components/atoms/Separator`                   | built  |
| atoms     | Skeleton         | animated loading placeholder using design tokens and reduced-motion support                                                                        | `components/atoms/Skeleton`                    | built  |
| atoms     | Switch           | shadcn Base UI switch with sm/default sizes and token states                                                                                       | `components/atoms/Switch`                      | built  |
| atoms     | Table            | shadcn table primitives (header, body, footer, row, head, cell, caption) using project table styling                                               | `components/atoms/Table`                       | built  |
| atoms     | Textarea         | shadcn multi-line input with token focus ring and invalid state                                                                                    | `components/atoms/Textarea`                    | built  |
| atoms     | Toggle           | shadcn Base UI toggle with cva variants and sizes using design tokens                                                                              | `components/atoms/Toggle`                      | built  |
| atoms     | Tooltip          | shadcn Base UI tooltip provider, trigger and portal content with token styling                                                                     | `components/atoms/Tooltip`                     | built  |
| molecules | Calendar         | shadcn calendar built on react-day-picker with token day, range and selection states                                                               | `components/molecules/Calendar`                | built  |
| molecules | Command          | shadcn/cmdk command palette with dialog, input group, groups, items and shortcuts                                                                  | `components/molecules/Command`                 | built  |
| molecules | DateTimePicker   | date-time picker composing Calendar, Popover and Select for forms (dates + hour/minute/period)                                                     | `components/molecules/DateTimePicker`          | built  |
| molecules | DropdownMenu     | shadcn Base UI menu primitives (items, labels, checkbox/radio items, submenus, shortcuts) using tokens                                             | `components/molecules/DropdownMenu`            | built  |
| molecules | Empty            | shadcn empty state with media, header, title, description and content slots                                                                        | `components/molecules/Empty`                   | built  |
| molecules | Field            | shadcn field set, legend, group, label, title, description, separator and error slots                                                              | `components/molecules/Field`                   | built  |
| molecules | FormField        | accessible label + hint + error wrapper for form controls                                                                                          | `components/molecules/FormField`               | built  |
| molecules | InputGroup       | shadcn input group with addons, buttons, text, input and textarea slots                                                                            | `components/molecules/InputGroup`              | built  |
| molecules | LocationPicker   | cascading division → district dropdown built on DropdownMenu submenus for location forms                                                           | `components/molecules/LocationPicker`          | built  |
| molecules | Popover          | shadcn Base UI popover with trigger, content, header, title and description                                                                        | `components/molecules/Popover`                 | built  |
| molecules | RouteMap         | accessible stylized route map with marker tones and a screen-reader list alternative                                                               | `components/molecules/RouteMap`                | built  |
| molecules | StateBlock       | loading / empty / error-with-retry block shared by data screens                                                                                    | `components/molecules/StateBlock`              | built  |
| molecules | Tabs             | shadcn Base UI tabs with default/line list variants using tokens                                                                                   | `components/molecules/Tabs`                    | built  |
| molecules | Toast            | shadcn Base UI toast provider, viewport, toast parts, icons and manager helpers                                                                    | `components/molecules/Toast`                   | built  |
| organisms | DataTable        | shadcn/TanStack Table data table: toolbar search + Columns menu, sortable headers, checkbox selection, skeleton loading rows and Pagination footer | `components/organisms/DataTable`               | built  |
| templates | Dialog           | shadcn Base UI dialog with overlay, content, header, footer, title, description and close button                                                   | `components/templates/Dialog`                  | built  |
| templates | Drawer           | shadcn Base UI drawer with overlay, snap points, swipe handle, content, header, footer, title and description                                      | `components/templates/Drawer`                  | built  |
| templates | MainLayout       | operations shell: navy sidebar with route links, desktop collapse toggle, mobile drawer, status card, search top bar and slot                      | `components/templates/MainLayout`              | built  |
| templates | Modal            | accessible centered dialog with focus trap, Escape/backdrop close, scrollable body and title bar                                                   | `components/templates/Modal`                   | built  |
| templates | Sheet            | shadcn Base UI side sheet with overlay, content, header, footer, title and description                                                             | `components/templates/Sheet`                   | built  |
| templates | Sidebar          | shadcn sidebar provider, collapsible sidebar, groups, menus, trigger and mobile sheet composition                                                  | `components/templates/Sidebar`                 | built  |
| pages     | Landing          | marketing landing page converted from `landing.html`: nav, hero widgets, features, visibility, industries, leaders, footer                         | `components/pages/marketing/Landing`           | built  |
| pages     | Dashboard        | operations overview converted from `dashboard.html`: KPIs, Recharts donut, shipments, fleet map                                                    | `components/pages/operations/Dashboard`        | built  |
| pages     | Trucks           | fleet table with search/status filters, pagination and create/edit form                                                                            | `components/pages/operations/Trucks`           | built  |
| pages     | Bookings         | bookings table with filters, cancel confirmation and idempotent booking form                                                                       | `components/pages/operations/Bookings`         | built  |
| pages     | Emergencies      | emergencies table with filters, pagination and report/edit forms                                                                                   | `components/pages/operations/Emergencies`      | built  |
| pages     | EmergencyDetail  | emergency header, report details, affected cargo, rescue plan history and rescue planning panel                                                    | `components/pages/operations/EmergencyDetail`  | built  |
| pages     | RescuePlans      | rescue operations list aggregating plans across emergencies                                                                                        | `components/pages/operations/RescuePlans`      | built  |
| pages     | RescuePlanDetail | plan candidates, rejected candidates, limitations, allocations and approve/reject decision area                                                    | `components/pages/operations/RescuePlanDetail` | built  |
| pages     | AuditLog         | audit filter bar and paginated audit table                                                                                                         | `components/pages/operations/AuditLog`         | built  |

## Planned reusable components

Create these only when their screen needs them; reuse existing atoms and layers first per `frontend/skill-docs/design-system-writer/DESIGN.md` — `7. Reusable UI Components`.

| Layer     | Names                                                      | Purpose                                                                   |
| --------- | ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| atoms     | Spinner, IconButton                                        | loading indicator and icon-only action with accessible name and tooltip   |
| molecules | Card, MetricCard                                           | surface container and KPI card if reused beyond pages                     |
| organisms | TruckTable, BookingTable, EmergencyTable, AuditLogTable    | screen-specific wrappers only if custom layout is needed beyond DataTable |
| organisms | TruckForm, BookingForm, EmergencyForm, RescueCandidateList | workflows currently live in page `Parts/`                                 |
| templates | ErrorView, ConfirmDialog, ErrorBoundary                    | dialog and shell state blocks                                             |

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
- shadcn/Base UI primitives keep their shadcn structure and `data-slot` attributes, but every color, radius and shadow uses design-token utilities from `frontend/skill-docs/03-design-tokens.md`; no shadcn theme-variable classes.
- Style with Tailwind CSS utility classes matching `landing.html` / `dashboard.html` and `frontend/skill-docs/03-design-tokens.md`; use tokens for brand/status colors, radii and shadows, and use `cn()` from `@/utils/ClassNames.Utils` for conditional/merged classes.
- Status must include a label and/or icon in addition to color; use the temperature/operational status mapping.
- Components never call HTTP directly and never hold mock objects; data enters through page/domain services.
- Every data view handles loading, empty, error, pending, conflict and filled states; buttons disable while requests are pending.
- Accessibility: semantic markup, visible focus, labels, `alt` on images, accessible names on icon-only buttons, keyboard-operable dialogs.
- Forms use `react-hook-form` with `@hookform/resolvers/zod` and Zod schemas; generic icons use `lucide-react` through the `Icon` atom.
- Add the component row here and update `frontend/skill-docs/06-services.md` / `frontend/skill-docs/11-roadmap.md` in the same change.
- Use `frontend/skill-docs/templates/` when creating a new file set. See `frontend/skill-docs/02-folder-structure.md` for folder placement.

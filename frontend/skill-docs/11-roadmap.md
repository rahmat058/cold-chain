# Roadmap

The frontend runs on **Next.js latest (16.5.2) App Router** + React 19 + TypeScript. Wiring order is bottom to top; backend phases are tracked in `skills/plan-writer/PLAN.md`.

## Configured now

| Need                | Tool                                                        | Location                                                                                                                             |
| ------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Framework / routing | Next.js latest App Router                                   | `src/app/`                                                                                                                           |
| Server state        | TanStack Query                                              | `src/app/providers.tsx`, page/domain services                                                                                        |
| Global UI state     | Zustand                                                     | `src/store/alerts/`, `src/hooks/useAlertCount*`, synced in `src/app/providers.tsx`                                                   |
| Styling             | Tailwind CSS v4 + design tokens matched to the HTML mockups | `src/styles/`, `postcss.config.mjs`, `frontend/skill-docs/03-design-tokens.md`, `frontend/skill-docs/design-system-writer/DESIGN.md` |
| UI primitives       | shadcn/Base UI components restyled with design tokens       | `src/components/atoms/`, `src/components/molecules/`, `src/components/templates/`                                                    |
| Charts              | Recharts                                                    | `src/components/pages/operations/Dashboard/Parts/DashboardCharts.Component.tsx`                                                      |
| Tests               | Vitest + Testing Library                                    | `vitest.config.ts`, `src/test/*`                                                                                                     |
| HTTP boundary       | Axios `http` wrapper with typed `ApiError`                  | `src/services/http/`                                                                                                                 |

Server state uses TanStack Query; shared global UI state (notification alert badge count) uses Zustand; forms use `react-hook-form` + Zod validation; screen data/state logic lives in hooks under `src/hooks/`. No Redux/slices/sagas.

## Built end to end

| Route                          | Component                     | Shell      | Data                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------ | ----------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                            | `marketing/Landing`           | none       | static marketing landing: full-first-screen truck-photo hero with floating fleet widgets, 4-column platform highlights strip below the hero, white navbar with primary hover underline, token-based CSS motion and scroll reveal, split-booking example, route map, navy footer with primary CTA and a right-aligned project note; links to `/dashboard`, `/bookings`, `/emergencies` |
| `/dashboard`                   | `operations/Dashboard`        | MainLayout | `Dashboard.Services.ts` → overview + trucks + bookings + emergencies (`GET /api/dashboard/overview`, lists); Recharts temperature donut                                                                                                                                                                                                                                               |
| `/trucks`                      | `operations/Trucks`           | MainLayout | `services/trucks` list/create/update with filters, pagination and form validation                                                                                                                                                                                                                                                                                                     |
| `/bookings`                    | `operations/Bookings`         | MainLayout | `services/bookings` list/create (Idempotency-Key)/cancel with filters, pagination and conflict handling                                                                                                                                                                                                                                                                               |
| `/emergencies`                 | `operations/Emergencies`      | MainLayout | `services/emergencies` list/create/update + `services/trucks` picker                                                                                                                                                                                                                                                                                                                  |
| `/emergencies/[emergencyId]`   | `operations/EmergencyDetail`  | MainLayout | `services/emergencies` detail + `services/rescue` plan generation                                                                                                                                                                                                                                                                                                                     |
| `/rescue-plans`                | `operations/RescuePlans`      | MainLayout | aggregates `GET /api/emergencies` + `GET /api/emergencies/:id` plan summaries                                                                                                                                                                                                                                                                                                         |
| `/rescue-plans/[rescuePlanId]` | `operations/RescuePlanDetail` | MainLayout | `services/rescue` detail + approve/reject with version conflict refresh                                                                                                                                                                                                                                                                                                               |
| `/audit-logs`                  | `operations/AuditLog`         | MainLayout | `services/audit` filter bar, pagination and metadata summary                                                                                                                                                                                                                                                                                                                          |

All PRD FR-08 operations screens are wired to the real backend APIs; mutations invalidate affected queries and show loading/empty/error/pending/conflict states.

## Order to wire

1. Tokens, atoms and shared status/badge primitives (no data).
2. Molecules and organisms with typed data/states.
3. Templates and shell layouts.
4. Pages, route by route, against real backend services; handle loading/empty/error/pending/conflict/filled states.
5. Services and query invalidation per domain; remove temporary mocks in the same change.
6. Tests and frontend/skill-docs/registries updated in the same change; finish with `frontend/skill-docs/13-review-checklist.md`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

See `skills/plan-writer/PLAN.md` Phase 6 and `skills/features-writer/FEATURES.md` F-10 for the cross-feature frontend checklist.

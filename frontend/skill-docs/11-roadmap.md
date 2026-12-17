# Roadmap

The frontend runs on **Next.js latest (16.5.2) App Router** + React 19 + TypeScript. Wiring order is bottom to top; backend phases are tracked in `skills/plan-writer/PLAN.md`.

## Configured now

| Need                | Tool                                                     | Location                                                                                                                             |
| ------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Framework / routing | Next.js latest App Router                                | `src/app/`                                                                                                                           |
| Server state        | TanStack Query                                           | `src/app/providers.tsx`, page/domain services                                                                                        |
| Styling             | Tailwind CSS v4 + design tokens + assignment style guide | `src/styles/`, `postcss.config.mjs`, `frontend/skill-docs/03-design-tokens.md`, `frontend/skill-docs/design-system-writer/DESIGN.md` |
| Tests               | Vitest + Testing Library                                 | `vitest.config.ts`, `src/test/*`                                                                                                     |
| HTTP boundary       | Axios `http` wrapper with typed `ApiError`               | `src/services/http/`                                                                                                                 |

No Redux/store/saga is planned. Forms use local state + Zod validation and the service/TanStack Query mutation pattern.

## Built end to end

| Route        | Component              | Shell      | Data                                                                                                                           |
| ------------ | ---------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `/`          | `marketing/Landing`    | none       | static marketing content from `DESIGN.md` (links to `/dashboard`)                                                              |
| `/dashboard` | `operations/Dashboard` | MainLayout | `Dashboard.Services.ts` → dashboard overview + trucks + bookings + emergencies services (`GET /api/dashboard/overview`, lists) |

`src/app/dashboard/page.tsx` renders the operations console shell with local section state until each screen route is added. `src/app/page.tsx` renders the landing page designed from the supplied mockups.

## Operations screens still to wire

Required screens from `skills/prd-writer/PRD.md` FR-08 and `frontend/skill-docs/design-system-writer/DESIGN.md` — `8. Navigation and Page Layouts`:

| Screen                                                | Route                          | Component folder              | Backend services                          |
| ----------------------------------------------------- | ------------------------------ | ----------------------------- | ----------------------------------------- |
| Trucks list + create/edit                             | `/trucks`                      | `operations/Trucks`           | `services/trucks`                         |
| Bookings list + booking form                          | `/bookings`                    | `operations/Bookings`         | `services/bookings`                       |
| Emergencies list + create                             | `/emergencies`                 | `operations/Emergencies`      | `services/emergencies`                    |
| Emergency detail + affected cargo + rescue generation | `/emergencies/[emergencyId]`   | `operations/EmergencyDetail`  | `services/emergencies`, `services/rescue` |
| Rescue plan detail + approve/reject                   | `/rescue-plans/[rescuePlanId]` | `operations/RescuePlanDetail` | `services/rescue`                         |
| Audit log list                                        | `/audit-logs`                  | `operations/AuditLog`         | `services/audit`                          |

All domain services (`services/trucks`, `services/bookings`, `services/emergencies`, `services/rescue`, `services/audit`, `services/dashboard`) are implemented and tested against the API contract; wiring the remaining screens onto them is the next step.

## Order to wire

1. Tokens, atoms and shared status/badge primitives (no data).
2. Molecules and organisms with typed data/states.
3. Templates and shell layouts.
4. Pages, route by route, against real backend services; handle loading/empty/error/pending/conflict/filled states.
5. Services and query invalidation per domain; remove temporary mocks in the same change.
6. Tests and frontend/skill-docs/registries updated in the same change; finish with `frontend/skill-docs/13-review-checklist.md`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

See `skills/plan-writer/PLAN.md` Phase 6 and `skills/features-writer/FEATURES.md` F-10 for the cross-feature frontend checklist.

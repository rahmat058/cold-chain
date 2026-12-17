---
name: frontend-feature
description: Add or change a frontend feature following the frontend docs layering, naming, tokens, services and registry rules in frontend/skill-docs. Use for any UI component, page, service, mock or hook under frontend/ (Next.js latest App Router).
---

# Frontend feature workflow

## Source documents

| Document / asset                                     | Read for                                                                                                                                                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/prd-writer/PRD.md`                           | scope/constraints and submission requirements; roles/dispatcher attribution; FR-08 operations-console screens and UI requirements; non-functional requirements; state models; demo scenarios A–G; success criteria. |
| `skills/api-spec-writer/API.md`                      | `1. Conventions` (envelopes and status codes); `3`–`9` request/response shapes; `11. Validation Rules`; `1. Conventions` (Error code catalogue) for plain-language conflict messages.                               |
| `frontend/skill-docs/design-system-writer/DESIGN.md` | Visual direction, brand, color tokens, typography, components, states and accessibility (full assignment style guide).                                                                                              |
| `frontend/skill-docs/design-system-writer/assets/`   | Brand logos/mark and icon assets under `public/`; UI mockup screenshots under `website-mockup-images/`.                                                                                                             |
| `frontend/skill-docs/03-design-tokens.md`            | Token files, color/status mapping, typography, 4 px spacing, layout, responsive and hard token rules.                                                                                                               |
| `skills/plan-writer/PLAN.md`                         | Phase 6 frontend operations console; `6. Cross-Cutting Workstreams` (Testing plan); `10. Submission Checklist`.                                                                                                     |

Repository sources: `frontend/skill-docs/README.md`, `frontend/skill-docs/01-architecture.md` through `frontend/skill-docs/14-agent-setup.md`, `frontend/skill-docs/templates/` (`atom`, `molecule`, `organism`, `page`, `service`, `query-state`, `form`, `test`), `frontend/skill-docs/decisions/`, `rules/scoped/frontend.md`, `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`.

Framework: Next.js latest (16.5.2) App Router + React 19 + TypeScript. Route entries live in `src/app/` (`layout.tsx`, `providers.tsx`, `page.tsx`). Server Components are default; add `"use client"` only when hooks, local state, TanStack Query or browser APIs are needed. No react-router, no Redux/store/slices/sagas.

1. Read the source sections above, `rules/scoped/frontend.md`, and the matching `frontend/skill-docs/` files before editing.
2. Search `frontend/skill-docs/04-components.md`, `06-services.md`, `10-mocks.md` and existing source first. Reuse what exists; never create duplicates.
3. Pick one layer/category: atom, molecule, organism, template, page, service, query hook, form, temporary mock or shared type. Keep import direction `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`; a page never imports another page.
4. Copy the matching template from `frontend/skill-docs/templates/` (`atom`, `molecule`, `organism`, `page`, `service`, `query-state`, `form`, `test`).
5. Create the folder/files with exact naming from `frontend/skill-docs/05-naming-conventions.md`: `X.Component.tsx`, `X.Layout.tsx`, `X.Types.ts`, `X.Tests.ts` (`.tsx` when rendering JSX), `X.Services.ts`, `X.Service.ts`, `X.Utils.ts`, `index.ts`, and Next.js route files. Do not create CSS Module/stylesheet files, `X.Slice.ts` or `X.Saga.ts`.
6. Write `X.Types.ts` first, aligned with request/response shapes in `skills/api-spec-writer/API.md` — `3`–`9`. No `any`.
7. For a screen, create/reuse the page folder under `src/components/pages/operations/<Name>` and add a Next.js App Router entry at `src/app/<segment>/page.tsx` importing that page's Layout. Mark the route entry/component `"use client"` only when it owns client state/hooks/query.
8. Route all data through a service; only `services/http` talks to the network via axios. Components never call `http` directly and never hold mock objects. Use TanStack Query for server state, `react-hook-form` with Zod (`@hookform/resolvers/zod`) for forms, and local state for UI; invalidate/refetch affected queries after mutations; disable actions while pending; never fake success. Cover the FR-08 screens: Dashboard overview, Trucks list + create/edit, Bookings list + booking form, Emergencies list + create, Emergency detail + affected cargo + rescue generation, Rescue plan detail + approve/reject, Audit log list.
9. Style with Tailwind CSS v4 utility classes mapped from design tokens in `src/styles/globals.css` (`@theme`) per `frontend/skill-docs/03-design-tokens.md`. Never create `*.module.css` files; no arbitrary hex or magic spacing utilities. Use `cn()` from `@/utils/ClassNames.Utils` for conditional/merged classes and follow the assignment guardrail `frontend/skill-docs/design-system-writer/DESIGN.md`; status must include label/icon, never color alone; accessibility focus/labels/keyboard/reduced motion. Use the `Icon` atom (backed by `lucide-react`) for icons, the Radix-based `Select` atom for dropdowns, and the centered `Modal` template for create/edit forms. Handle loading, empty, error, filled, pending and conflict states; show `skills/api-spec-writer/API.md` — `1. Conventions` (Error code catalogue) conflict messages in plain language.
10. Update registries/docs in the same change: `frontend/skill-docs/04-components.md`, `frontend/skill-docs/06-services.md`, `frontend/skill-docs/08-routing.md`, `frontend/skill-docs/10-mocks.md`, `frontend/skill-docs/11-roadmap.md`; add/update tests. Use `frontend/skill-docs/13-review-checklist.md`.
11. Add `X.Tests.ts(x)`, review `frontend/skill-docs/13-review-checklist.md`, and run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` in `frontend/`.

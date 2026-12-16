---
name: frontend-feature
description: Add or change a frontend feature following the frontend docs layering, naming, tokens, services and registry rules in frontend/docs. Use for any UI component, page, service, mock or hook under frontend/ (Next.js latest App Router).
---

# Frontend feature workflow

## Source documents

| Document / asset | Read for |
| --- | --- |
| `skills/prd-writer/PRD.md` | §04 scope and constraints (TypeScript ecosystem, core logic only, no authentication screens, single-command Docker), §05 submission requirements. |
| `skills/prd-writer/PRD.md` | §2 roles and dispatcher attribution; §4 FR-08 required operations-console screens and UI requirements; §5 non-functional requirements; §6 state models; §7 demo scenarios A–G; §8 success criteria. |
| `skills/api-spec-writer/API.md` | §1 envelopes and status codes; §3–§9 request/response shapes; §10 validation; §11 error codes for plain-language conflict messages. |
| `frontend/docs/skills/design-system-writer/DESIGN.md` | Visual direction, brand, color tokens, typography, components, states and accessibility (guardrail). |
| `frontend/docs/skills/design-system-writer/assets/` | Brand logos/mark and icon assets under `public/`; UI mockup screenshots under `website-mockup-images/`. |
| `skills/plan-writer/PLAN.md` | Phase 6 frontend operations console; §6 testing plan; §10 submission checklist. |

Repository sources: `frontend/docs/skills/design-system-writer/DESIGN.md`, `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `rules/scoped/frontend.md`, `frontend/docs/01-architecture.md`, `frontend/docs/02-folder-structure.md`, `frontend/docs/04-components.md`, `frontend/docs/05-naming-conventions.md`, `frontend/docs/06-services.md`, `frontend/docs/07-state-management.md`, `frontend/docs/08-routing.md`, `frontend/docs/09-testing.md`.

Framework: Next.js latest (16.5.2) App Router + React 19 + TypeScript. Route entries live in `src/app/` (`layout.tsx`, `providers.tsx`, `page.tsx`). No react-router.

1. Read the migrated source sections and `rules/scoped/frontend.md` plus the matching `frontend/docs/` files before editing.
2. Search `frontend/docs/04-components.md` (and `06-services.md`, `10-mocks.md`) first. Reuse what exists.
3. Pick one layer: atom, molecule, organism, template, page, service, context, hook, util, mock or shared type.
4. Copy the matching template from `frontend/docs/templates/`.
5. Create the folder and files using the exact naming suffix (`X.Component.tsx`, `X.Styles.module.css`, `X.Types.ts`, `X.Tests.ts`, `X.Services.ts`, `X.Service.ts`, `X.Slice.ts`, `X.Saga.ts`, `X.Utils.ts`, `index.ts`).
6. For a screen, create/reuse the page folder under `src/components/pages/operations/<Name>` and add a Next.js App Router entry at `src/app/<segment>/page.tsx` importing that page's Layout. Mark the route entry `"use client"` only when it owns client state/hooks.
7. Write `X.Types.ts` first, aligned with the request/response shapes in `skills/api-spec-writer/API.md` §3–§9. No `any`.
8. Route all data through a service; only `services/http` talks to the network. Components never hold mock objects. Cover the FR-08 screens: Dashboard overview, Trucks list + create/edit, Bookings list + booking form, Emergencies list + create, Emergency detail + affected cargo + rescue generation, Rescue plan detail + approve/reject, Audit log list.
9. Style only with tokens/CSS variables. No hex in `*.Styles.module.css`. Follow the design guardrail `frontend/docs/skills/design-system-writer/DESIGN.md` and reuse `frontend/docs/skills/design-system-writer/assets/public/` brand/icons where appropriate. Handle loading, empty, error, conflict and filled states; show `skills/api-spec-writer/API.md` §11 conflict messages in plain language; disable actions while pending; never fake success.
10. Add the registry row in `docs/04-components.md` (or service/mock doc) and update the layer barrel.
11. Add `X.Tests.ts` and run `pnpm check:structure`, `pnpm typecheck`, `pnpm test`, `pnpm build` in `frontend/`.

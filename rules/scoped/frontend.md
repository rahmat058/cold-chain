# Frontend rules (`frontend/**`)

Source of truth for structure, naming, styling and data flow: `frontend/skill-docs/README.md`, `frontend/skill-docs/01-architecture.md` through `frontend/skill-docs/14-agent-setup.md`, plus the design guardrail in `frontend/skill-docs/design-system-writer/DESIGN.md`, `frontend/skill-docs/03-design-tokens.md` and its assets. The docs win over this summary; update both in the same change if they conflict.

## Framework

- Next.js latest (16.5.2) App Router + React 19 + TypeScript. Route entries live in `src/app/` (`layout.tsx`, `providers.tsx`, `page.tsx`, nested `page.tsx` files); no react-router.
- Server Components by default. Add `"use client"` only to files that need hooks, local state, TanStack Query or browser APIs.
- Environment variables exposed to the browser use `NEXT_PUBLIC_*` and are parsed once in `src/config/env.ts`. Never put secrets in them.
- Frontend/design skill sources live in `.commandcode/skills/` (`frontend-feature`, `design-system-writer`); the design guardrail `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`. Templates live in `frontend/skill-docs/templates/`.

## Layers and imports

- One direction only: `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`. A lower layer never imports a higher layer. Next.js route entries in `src/app/` import page folders from `pages/`.
- A page never imports another page. Pages stay isolated.
- Only `services/http` talks to the network (axios) with base `/api/v1`; domain services call version-relative paths (`/trucks`, `/trucks/:id/slots`, `/trucks/:id/telemetry`, `/bookings`, `/disruptions`, `/rescue-plans`, `/audit-logs`, `/dashboard/overview`, `/search`, `/simulations`). Components never call HTTP directly; pages/components go through `services/<domain>/<domain>.service.ts` (or page `X.Services.ts`).
- Components never hold mock objects. A temporary mock lives behind the service seam per `frontend/skill-docs/10-mocks.md`; final UI mutations call the real backend.
- Every component/service folder has an `index.ts` barrel and exports through the layer barrel. Cross-layer imports use the `@/` alias; relative imports stay inside one folder.
- Use TanStack Query for server state, Zustand (`src/store/`) only for small shared global UI state such as the notification alert badge count, `react-hook-form` with Zod (`@hookform/resolvers/zod`) for forms, and local state for screen UI state; no Redux/slices/sagas in this prototype.
- Reusable stateful logic and screen data/state hooks live under `src/hooks/useX/` (folder-per-hook with tests). Zustand stores live under `src/store/<domain>/<domain>.store.ts`; never store server list/detail data in Zustand.

## Naming

- Follow `frontend/skill-docs/05-naming-conventions.md`: `X.Component.tsx`, `X.Layout.tsx`, `X.Types.ts`, `X.Tests.ts(.tsx)`, `X.Services.ts`, `X.Service.ts`, `X.Utils.ts`, `index.ts`, Next.js route files (`page.tsx`, `layout.tsx`, `providers.tsx`). Do not create CSS Module or separate stylesheet files.
- Layer folders are lowercase; component/screen folders are PascalCase; service/util folders are lowercase; route segments are lowercase kebab-case.
- A component folder without a registry row in `frontend/skill-docs/04-components.md` fails review. New services go to `frontend/skill-docs/06-services.md`, new temporary mocks to `frontend/skill-docs/10-mocks.md`, and completed pages/routes update `frontend/skill-docs/08-routing.md` and `frontend/skill-docs/11-roadmap.md`.

## Styling and UX

- Style with Tailwind CSS v4 utility classes mapped from design-token theme variables in `src/styles/globals.css` (`@theme`) and `src/styles/tokens/*`, matching the root HTML mockups `landing.html` and `dashboard.html` (Poppins in place of the mockups' Inter, Tailwind radii, mockup shadows/spacing). Never create `*.module.css` files; use token utilities (`bg-brand-600`, `text-text-secondary`, `p-4`, `rounded-xl`, `shadow-card`) and `cn()` from `src/utils/ClassNames.Utils.ts` for conditional/merged classes. Mockup-specified arbitrary sizes and inline-SVG hex attributes lifted directly from the HTML are allowed.
- Follow `frontend/skill-docs/03-design-tokens.md` and the assignment visual direction in `frontend/skill-docs/design-system-writer/DESIGN.md`: white canvas, deep navy navigation, cool blue actions, Poppins/system sans, status colors paired with labels/icons, temperature status mapping.
- Use the shared `Icon` atom backed by `lucide-react` for icons, the Radix-based `Select` atom for dropdowns, and the centered `Modal` template for create/edit forms.
- Every data view handles loading, empty, error, filled, pending and conflict states. Disable actions while requests are pending. Show API conflict messages in plain language. Never fake success for a failed backend operation.
- Refresh/invalidate affected TanStack Query data after mutations.
- Accessibility: semantic markup, visible keyboard focus, labels on inputs, `alt` on images, accessible names on icon-only buttons, no status conveyed by color alone, keyboard-operable dialogs, reduced-motion support.

## Cold-chain screens (from PRD)

Operations console screens are: Dashboard overview, Trucks list + create/edit, Truck detail with derived slot map + telemetry form, Bookings list + booking form + detail/cancel, Emergencies list + create form, Emergency detail with affected cargo and rescue generation, Rescue plan detail with approve -> execute/reject, Rescue Operations, Audit log list, and Load Tests (`/simulations`). No login or auth screens.

- Rescue plan actions use `revision`/`expectedRevision`: pending plans approve to `APPROVED` (no dispatch yet), approved plans execute to `DISPATCHED`; stale conflicts show plain-language errors and refetch.
- Telemetry forms submit an editable `Idempotency-Key`, show real breach/non-breach results and never fake success. Load Tests cards run real backend simulations with pending/error/result states and query invalidation.

## Guardrails

- Run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` and review `frontend/skill-docs/13-review-checklist.md` before calling frontend work done.
- Do not use React code inside `services/`, `utils/`; no direct service/http imports inside atoms/molecules.
- Use the matching template in `frontend/skill-docs/templates/` (`atom`, `molecule`, `organism`, `page`, `service`, `query-state`, `form`, `test`).
- Never edit generated agent adapters; run `scripts/sync-agent-rules.sh` from the repo root.

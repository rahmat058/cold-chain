# Frontend rules (`frontend/**`)

Source of truth for structure, naming, styling and data flow: `frontend/docs/01-architecture.md` through `frontend/docs/14-agent-setup.md`, plus the design guardrail in `frontend/docs/skills/design-system-writer/DESIGN.md` and its assets. The docs win over this summary; update both in the same change if they conflict.

## Framework

- Next.js latest (16.5.2) App Router + React 19 + TypeScript. Route entries live in `src/app/` (`layout.tsx`, `providers.tsx`, `page.tsx`, nested `page.tsx` files); no react-router.
- Server Components by default. Add `"use client"` only to files that need hooks, local state or browser APIs.
- Environment variables exposed to the browser use `NEXT_PUBLIC_*` and are parsed once in `src/config/env.ts`. Never put secrets in them.
- Frontend/design guardrail skills live in `frontend/docs/skills/` (`frontend-feature`, `design-system-writer`).

## Layers and imports

- One direction only: `styles/tokens -> atoms -> molecules -> organisms -> templates -> pages`. A lower layer never imports a higher layer. Next.js route entries in `src/app/` import page folders from `pages/`.
- A page never imports another page. Pages stay isolated and lazy-loadable.
- Only `services/http` talks to the network (`fetch`/`axios`). Components never call HTTP directly; pages/components go through `services/<domain>/<domain>.service.ts` (or page `X.Services.ts`).
- A mock is replaced in one place, the service layer. Components never hold mock objects.
- Every folder has an `index.ts` barrel and exports through the layer barrel. Cross-layer imports use the `@/` alias; relative imports stay inside one folder.

## Naming

- Follow `docs/05-naming-conventions.md`: `X.Component.tsx`, `X.Layout.tsx`, `X.Styles.module.css`, `X.Types.ts`, `X.Tests.ts`, `X.Services.ts`, `X.Service.ts`, `X.Slice.ts`, `X.Saga.ts`, `X.Utils.ts`.
- Layer folders are lowercase; component folders are PascalCase; service/util folders are lowercase.
- A component folder without a registry row in `docs/04-components.md` fails review. New services go to `docs/06-services.md`, new mocks to `docs/10-mocks.md`, and completed pages update `docs/11-roadmap.md`.

## Styling and UX

- Use design tokens only (`src/styles/tokens/*` and CSS variables from `src/styles/globals.css`). No hex values in `*.Styles.module.css`; `pnpm check:structure` fails on them.
- Use the cold-chain visual direction in `frontend/docs/skills/design-system-writer/DESIGN.md`: white canvas, deep navy navigation, cool blue actions, Inter/system sans, status colors paired with labels/icons.
- Every data view handles loading, empty, error and filled states. Disable actions while requests are pending. Show API conflict messages in plain language.
- Accessibility: semantic markup, visible keyboard focus, labels on inputs, `alt` on images, accessible names on icon-only buttons, no status conveyed by color alone.
- Refresh server data after mutations and never fake success for a failed backend operation.

## Cold-chain screens (from PRD)

Operations console screens are: Dashboard overview, Trucks list + create/edit, Bookings list + booking form, Emergency list + create form, Emergency detail with affected cargo and rescue generation, Rescue plan detail with approve/reject, Audit log list. No login or auth screens.

## Guardrails

- Run `pnpm check:structure`, `pnpm typecheck`, `pnpm test`, `pnpm build` before calling frontend work done.
- Do not use React code inside `services/`, `utils/` or `store/`.
- Do not hardcode raw spacing values; use the 4px spacing scale.
- Never edit generated agent adapters; run `scripts/sync-agent-rules.sh` from the repo root.

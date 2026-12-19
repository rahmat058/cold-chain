# 0006 Next.js App Router UI foundation

Status: Accepted
Date: 2026-12-16

## Context

ColdChain Pro needs a TypeScript operations console with multiple screens (Dashboard, Trucks, Bookings, Emergencies, Emergency detail, Rescue plan detail, Audit log). The assignment implementation plan calls for a Next.js + TypeScript frontend with single-command Docker execution. The previous project docs used outdated routing/store patterns; this repository needs one clear Next.js latest foundation.

## Decision

Use **Next.js latest (16.5.2) App Router + React 19 + TypeScript**:

| Concern             | Choice                                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Routing             | App Router route segments in `src/app/`; no react-router                                                                         |
| Root shell          | `src/app/layout.tsx` imports global CSS/metadata; `src/app/page.tsx` renders the operations console entry                        |
| Providers           | `src/app/providers.tsx` holds client-side TanStack Query provider                                                                |
| Server/client split | Server Components by default; add `"use client"` only when hooks/local state/TanStack Query/browser APIs are needed              |
| Server state        | TanStack Query; small shared UI state via Zustand (`src/store/`); local component/hook state for forms/UI; no Redux/slices/sagas |
| Styling             | Tailwind CSS v4 + tokens (`@theme` in `globals.css`, `src/styles/tokens/*`)                                                      |
| Runtime             | Next.js standalone server in Docker on port 3000 (mapped to `WEB_PORT`)                                                          |

Route entries stay thin and import page folders from `components/pages/operations/`. Each screen handles loading, empty, error, filled, pending and conflict states from the real backend.

## Consequences

| Good                                                   | Cost                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------- |
| file-system routing without route config               | requires Next.js conventions for `page.tsx`/`layout.tsx`      |
| server-first rendering with explicit client boundaries | must mark interactive query components `"use client"`         |
| one framework for dev/build/serve                      | standalone Docker output needs `.next/static` + `public` copy |

## Alternatives rejected

| Option                         | Why not                                                      |
| ------------------------------ | ------------------------------------------------------------ |
| Vite + separate router package | extra routing layer; not the assignment's Next.js plan       |
| pages router                   | older model; App Router is Next.js latest standard           |
| client-only SPA shell          | hides server-first defaults; would need manual routing setup |

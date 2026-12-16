# Architecture

Framework: **Next.js latest (16.5.2) App Router** with React 19 + TypeScript. Route entries live in `src/app/`; reusable UI follows the one-way layer order below. Design guardrails live in `docs/skills/design-system-writer/DESIGN.md` and `assets/`.

## Next.js entry points

| File | Job |
|---|---|
| `src/app/layout.tsx` | root HTML, metadata, global CSS and providers |
| `src/app/providers.tsx` | client TanStack Query provider |
| `src/app/page.tsx` | `/` operations console entry |

## One direction only

```
styles/tokens
    |
    v
  atoms  ->  molecules  ->  organisms  ->  templates  ->  pages
                                                |
                                          app Router, store
    ^                                           ^
    |                                           |
  utils  <----------------------------------  services
```

| Layer | Owns | Never does |
|---|---|---|
| tokens | color, spacing, type, radius, shadow, breakpoint | knows a component |
| atoms | one visual unit | app state, API, another layer |
| molecules | arrangement of atoms | API, store |
| organisms | a page section, may read one service | templates, pages, direct service calls |
| templates | layout with slots | data fetching |
| pages | route state, page API, `Parts/` | another page |
| services | requests, mapping, mocks | React, store |
| hooks | reusable stateful logic | JSX |
| utils | pure functions | imports from the app |

## Data flow

Read path:

```
page slice or component
      -> page X.Services.ts
            -> services/<domain>/<domain>.service.ts
                  -> services/http/http.service.ts  (or mock)
```

Write path is the same, plus a saga for the side effect and a slice update on success.

Rules:

1. A component never calls `services/http` directly.
2. A page never calls `axios`.
3. A mock is replaced in one place, the service, and the page does not change.

## Where does state live

| State | Home | Reason |
|---|---|---|
| form input | page slice or local state | one screen owns it |
| cart | page slice, service as truth | server has the cart |
| auth session | `context/Auth` plus `services/session` | every route reads it |
| theme | `context/Theme` plus `services/storage` | a settings switch |
| filters and sort | page slice | shareable by URL later |
| server lists | page slice | cached per screen |

Rule: if two unrelated pages need the same value, it is not page state.

## Env

No `.env` file is committed. Create one locally when a backend exists.

| Variable | Used by | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `services/http/http.config.ts` | `http://localhost:4000` |
| `NEXT_PUBLIC_APP_ENV` | `config/env.ts` | `development` |

`config/env.ts` validates `process.env.NEXT_PUBLIC_*` once and exports a typed object. Nothing else reads those env vars directly. Only `NEXT_PUBLIC_*` values are exposed to the browser; never put secrets in them.

## Error handling

| Layer | Job |
|---|---|
| service | throw a typed error, never swallow |
| page | show `ErrorView`, offer retry |
| route | `ErrorBoundary` catches render errors |
| global | `services/logger` records the error |

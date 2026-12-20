# Architecture

Framework: **Next.js latest (16.5.2) App Router** with React 19 + TypeScript. Route entries live in `src/app/`; reusable UI follows the one-way layer order below. Visual/UX guardrails live in `frontend/skill-docs/03-design-tokens.md`, `frontend/skill-docs/design-system-writer/DESIGN.md` and `frontend/skill-docs/design-system-writer/assets/`.

Requirement sources: `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, and `rules/scoped/frontend.md`.

## Next.js entry points

| File                         | Job                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| `src/app/layout.tsx`         | root HTML, metadata, global CSS and providers                                               |
| `src/app/providers.tsx`      | client TanStack Query provider, tooltip/toast providers and global UI sync (`"use client"`) |
| `src/app/page.tsx`           | `/` marketing landing entry                                                                 |
| `src/app/<segment>/page.tsx` | route entry for each operations screen (built)                                              |

Server Components are the default. Add `"use client"` only where hooks, local state, TanStack Query or browser APIs are needed.

## One direction only

```
styles/tokens -> Tailwind `@theme` tokens
    |
    v
  atoms  ->  molecules  ->  organisms  ->  templates  ->  pages
                                                |
                                                v
                                     services/<domain> -> services/http -> Express /api
```

| Layer     | Owns                                                               | Never does                           |
| --------- | ------------------------------------------------------------------ | ------------------------------------ |
| tokens    | color, spacing, type, radius, shadow, breakpoint                   | knows a component                    |
| atoms     | one visual unit                                                    | app state, API, another layer        |
| molecules | arrangement of atoms                                               | API, direct network calls            |
| organisms | a page section (tables, forms, KPI groups, lists)                  | imports templates/pages; direct HTTP |
| templates | layout shells with slots (`MainLayout`, `ErrorView`, `EmptyState`) | data fetching                        |
| pages     | screen state, page `X.Services.ts`, `Parts/`                       | imports another page                 |
| services  | requests, mapping through `services/http`                          | React or JSX                         |
| hooks     | reusable stateful logic and screen data/state hooks                | JSX                                  |
| store     | small shared global UI state via Zustand (e.g. alert badge count)  | server lists/details, JSX, network   |
| utils     | pure functions                                                     | imports from the app                 |

No layer may import a layer above it. A page never imports another page. Shared pieces move up to the lowest layer that can own them.

## Data flow

Read path:

```
src/app/<segment>/page.tsx
  -> components/pages/operations/<Name> (X.Layout.tsx + TanStack Query)
    -> X.Services.ts
      -> services/<domain>/<domain>.service.ts
        -> services/http/http.service.ts  (only network boundary; axios)
          -> Express /api
```

Write path:

```
form/page mutation -> TanStack Query useMutation -> services/<domain> -> services/http
  -> on success: invalidate/refetch affected queries
  -> on failure: show plain-language error/conflict; preserve input; never fake success
```

Rules:

1. Only `services/http` talks to the network. Components, pages and services never call `axios`/`fetch` directly.
2. A page never calls `services/http`; it goes through its `X.Services.ts` or a domain service.
3. A page never imports another page. Pages stay isolated.
4. A mock, if temporarily needed, lives behind the service boundary. Final UI mutations must call the real backend.
5. Request/response types align with `skills/api-spec-writer/API.md`; no `any`.

## Operations console screens (FR-08)

| Screen                                                | Route                          | Component folder                    | Status               |
| ----------------------------------------------------- | ------------------------------ | ----------------------------------- | -------------------- |
| Landing page (marketing)                              | `/`                            | `pages/marketing/Landing`           | built                |
| Privacy policy (marketing)                            | `/privacy`                     | `pages/marketing/Privacy`           | built                |
| Terms of service (marketing)                          | `/terms`                       | `pages/marketing/Terms`             | built                |
| Contact (marketing)                                   | `/contact`                     | `pages/marketing/Contact`           | built                |
| Dashboard overview                                    | `/dashboard`                   | `pages/operations/Dashboard`        | built (live summary) |
| Trucks list + create/edit                             | `/trucks`                      | `pages/operations/Trucks`           | built                |
| Bookings list + booking form                          | `/bookings`                    | `pages/operations/Bookings`         | built                |
| Emergencies list + create                             | `/emergencies`                 | `pages/operations/Emergencies`      | built                |
| Emergency detail + affected cargo + rescue generation | `/emergencies/[emergencyId]`   | `pages/operations/EmergencyDetail`  | built                |
| Rescue operations list                                | `/rescue-plans`                | `pages/operations/RescuePlans`      | built                |
| Rescue plan detail + approve/reject                   | `/rescue-plans/[rescuePlanId]` | `pages/operations/RescuePlanDetail` | built                |
| Audit log list                                        | `/audit-logs`                  | `pages/operations/AuditLog`         | built                |

No login, signup or authentication screens are built; authentication is out of scope.

## Where state lives

| State                                | Home                                               | Reason                                                |
| ------------------------------------ | -------------------------------------------------- | ----------------------------------------------------- |
| server lists, detail data, mutations | TanStack Query via page/domain service             | cache, refetch and invalidation for real API data     |
| shared global UI state               | Zustand store in `src/store/`, read via a hook     | one source for sidebar + navbar alert badges          |
| form inputs                          | react-hook-form + Zod validation                   | one screen owns the draft                             |
| filters/search/sort                  | screen hook/local state; URL params when shareable | list screen owns it                                   |
| dispatcher/actor label               | local demo state or simple field                   | UI is not a security boundary; audit attribution only |
| modal/drawer open state              | `useFormModal` hook or local state                 | one interaction owns it                               |

Server lists and details stay in TanStack Query. Zustand (`src/store/`) is limited to small shared global UI state such as the notification alert badge count; never copy server lists/details into it. If two unrelated screens need server data, share the query key/service. No Redux/slices/sagas layer is part of this prototype.

## Env

No real `.env` file is committed. Frontend env is validated once in `src/config/env.ts`.

| Variable              | Used by                        | Default                 |
| --------------------- | ------------------------------ | ----------------------- |
| `NEXT_PUBLIC_API_URL` | `services/http/http.config.ts` | `http://localhost:4000` |
| `NEXT_PUBLIC_APP_ENV` | `config/env.ts`                | `development`           |

Only `NEXT_PUBLIC_*` values reach the browser; never put secrets in them. `NEXT_PUBLIC_API_URL` is also passed as a Docker build arg.

## Error handling

| Layer          | Job                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------- |
| service/http   | throw typed `ApiError` / surface `{ error: { code, message, details } }`; never swallow   |
| page/component | show loading, empty, error and retry states; show API conflict messages in plain language |
| mutation       | disable submit/approve/reject while pending; refresh affected queries after success       |
| route          | error boundary for unexpected render errors                                               |
| global         | never expose stack traces, SQL, secrets or raw database errors                            |

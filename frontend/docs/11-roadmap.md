# Roadmap

The frontend runs on **Next.js latest (16.5.2) App Router** + React 19. Wiring order is bottom to top.

## Configured now

| Need | Tool | Location |
| --- | --- | --- |
| Framework / routing | Next.js latest App Router | `src/app/` |
| Server state | TanStack Query | `src/app/providers.tsx`, `services/*` |
| Styling | CSS Modules + design tokens | `src/styles/`, `X.Styles.module.css` |
| Tests | vitest, @testing-library/react | `vitest.config.ts`, `src/test/*` |

## Blocked on packages

| Need | Package | Files waiting |
| --- | --- | --- |
| Store | @reduxjs/toolkit, react-redux | `*.Slice.ts` |
| Side effects | redux-saga | `*.Saga.ts` |
| Forms | react-hook-form | form pages |
| i18n | i18next, react-i18next | i18n services |

## Built end to end

| Route | Component | Shell | Data |
| --- | --- | --- | --- |
| `/` | `operations/Dashboard` | MainLayout | `Dashboard.Services.ts` → `services/dashboard` |

`src/app/page.tsx` renders the operations console shell with local section state until each screen route is added.

## Operations screens still to wire

- Trucks list + create/edit
- Bookings list + booking form
- Emergencies list + create form
- Emergency detail + affected cargo + rescue plan generation
- Rescue plan detail + approve/reject
- Audit log list

## Order to wire

1. Tokens and atoms, no data.
2. Molecules, then organisms with mocks.
3. Templates and shell layouts.
4. Pages, route by route, mocks first.
5. Services last, one domain at a time, mock removed in the same change.

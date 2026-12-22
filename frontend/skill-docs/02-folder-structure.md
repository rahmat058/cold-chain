# Folder structure

Root is `src/`. Next.js latest uses the App Router: route entries and the root layout live in `src/app/`, while reusable UI, services and tokens live in the layer folders below. Feature folders use `index.ts` barrels.

```
src/
├── app/             Next.js App Router layout, providers and route entry pages
├── styles/          Tailwind theme tokens and global css
│   ├── tokens/      colors, theme, spacing, typography, radius, shadow, motion, breakpoints, zIndex
│   └── globals.css  Tailwind v4 import, @theme tokens and light/dark theme variables
├── components/
│   ├── atoms/       smallest visual units (Button, Badge, Icon, Text, ...)
│   ├── molecules/   two or three atoms together (Input, FormField, Reveal, ...)
│   ├── organisms/   page sections (DataTable, MarketingPageHero, forms, candidate lists)
│   ├── templates/   layout shells and page states (MainLayout, MarketingLayout, Modal, ...)
│   └── pages/       screen components under marketing/<Name>/ or operations/<Name>/, own state and Parts/
├── services/        http + domain services; the only place that talks outside
├── config/          env parsing and app constants
└── test/            test setup and render helper
```

Optional folders appear only when needed: `hooks/` (reusable stateful logic and screen hooks), `store/` (Zustand stores for small shared global UI state), `utils/` (pure helpers), `types/` (shared app types), `mocks/` (temporary service-layer fixtures). Do not create `src/routes/`; Next.js App Router handles routing, TanStack Query handles server state, and Zustand handles only small shared UI state.

| Folder                 | Put here                                                                               | Do not put here                       |
| ---------------------- | -------------------------------------------------------------------------------------- | ------------------------------------- |
| `app`                  | Next.js App Router `layout.tsx`, `providers.tsx`, `page.tsx` and nested route entries  | business logic or component internals |
| `styles/tokens`        | color, spacing, typography, radius, shadow, motion, breakpoint, z-index, theme tokens  | component styles                      |
| `components/atoms`     | Button, Badge, Icon, Pagination, Text, Spinner, Skeleton                               | API or page state                     |
| `components/molecules` | Input, Select, FormField, Reveal, Toast, DateTimePicker                                | page layout                           |
| `components/organisms` | DataTable, MarketingPageHero, KpiRow, truck/booking/emergency forms, candidate lists   | another page or shell                 |
| `components/templates` | MainLayout, MarketingLayout, Modal, Dialog, ErrorView, ConfirmDialog                   | data fetching                         |
| `components/pages`     | one folder per screen under `marketing/<Name>/` or `operations/<Name>/`, with `Parts/` | another page                          |
| `services`             | typed requests/mappers via `http`, domain services                                     | React/JSX or store imports            |
| `config`               | env parsing, constants                                                                 | secrets                               |
| `test`                 | setup, custom render with providers                                                    | product behavior tests                |
| `hooks`                | `useX` stateful hooks and screen data/state hooks                                      | JSX                                   |
| `store`                | Zustand stores for small shared global UI state (e.g. alert badge count)               | server lists/details, JSX, network    |
| `utils`                | `X.Utils.ts` pure functions                                                            | app imports                           |

## Page folder

```
components/pages/operations/Dashboard/
├── Dashboard.Layout.tsx
├── Dashboard.Types.ts
├── Dashboard.Tests.ts
├── Dashboard.Services.ts
├── Parts/
└── index.ts
```

A page without data drops `Services`; a page without named parts drops `Parts/`. Route entries in `src/app/<segment>/page.tsx` import page folders; pages never import pages.

## Current build status

| Area       | Location                                                                                                                                                      | State                                                                                                                                                                                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App Router | `src/app/`                                                                                                                                                    | root layout, providers, `/` landing, `/privacy`, `/terms`, `/contact` marketing entries and all `/dashboard` operations entries (route entries reading search params wrapped in Suspense)                                                                                                                                         |
| tokens     | `src/styles/tokens`                                                                                                                                           | color/theme/spacing/typography/radius/shadow/motion/breakpoints/zIndex                                                                                                                                                                                                                                                            |
| atoms      | `components/atoms`                                                                                                                                            | shadcn/Base UI atoms with token styles: `Alert`, `Avatar`, `Badge`, `Button`, `Checkbox`, `Icon`, `Input`, `Label`, `LinkButton`, `Pagination`, `Progress`, `Select`, `Separator`, `Skeleton`, `Switch`, `Table`, `Textarea`, `Toggle`, `Tooltip`                                                                                 |
| molecules  | `components/molecules`                                                                                                                                        | shadcn/Base UI molecules (`Calendar`, `Command`, `DropdownMenu`, `Empty`, `Field`, `InputGroup`, `Popover`, `Tabs`, `Toast`), `GlobalSearch`, plus `DateTimePicker`, `FormField`, `Reveal`, `RouteMap`, `StateBlock`                                                                                                              |
| organisms  | `components/organisms`                                                                                                                                        | `DataTable` shadcn/TanStack Table data table (including highlight row + scroll-into-view) and `MarketingPageHero` marketing subpage hero band                                                                                                                                                                                     |
| templates  | `components/templates`                                                                                                                                        | shadcn/Base UI templates (`Dialog`, `Drawer`, `Sheet`, `Sidebar`) plus `ConfirmDialog`, `MainLayout` operations shell (white sidebar, palette search trigger), `MarketingLayout` shared marketing shell and `Modal`                                                                                                               |
| pages      | `components/pages/marketing`, `components/pages/operations`                                                                                                   | `Landing`, `Privacy`, `Terms`, `Contact` and live operations screens (`Dashboard` KPIs, charts, map, tables, CRUD/edit/delete and URL highlight/filter deep links)                                                                                                                                                                |
| services   | `services/http`, `services/trucks`, `services/bookings`, `services/emergencies`, `services/rescue`, `services/audit`, `services/dashboard`, `services/search` | real HTTP wrapper (`get/getWithMeta/post/patch/delete`) and typed API integration for all PRD domains plus global search                                                                                                                                                                                                          |
| tests      | `vitest.config.ts`, `src/test`                                                                                                                                | Vitest + Testing Library configured                                                                                                                                                                                                                                                                                               |
| hooks      | `src/hooks`                                                                                                                                                   | `useDebouncedValue`, `useIsMobile`, `useAlertCount`, `useAlertCountSync`, `useSidebarLayout`, `useFormModal`, `useCommandPalette`, `useHighlightParam`, `useGlobalSearch`, `useDeleteRescuePlan`, `useTrucks`, `useTruckDetail`, `useBookings`, `useBookingDetail`, `useEmergencies`, `useEmergencyDetail`, `useRescuePlanDetail` |
| store      | `src/store`                                                                                                                                                   | `alerts` Zustand store for the shared notification badge count and `commandPalette` Zustand store for the global search palette open state                                                                                                                                                                                        |

`frontend/skill-docs/11-roadmap.md` lists what is still to wire, and `frontend/skill-docs/04-components.md` has the component registry rows.

# Folder structure

Root is `src/`. Next.js latest uses the App Router: route entries and layouts live in `src/app/`, while reusable UI, services and tokens live in the layer folders below. Feature folders use `index.ts` barrels.

```
src/
├── app/             Next.js App Router layout, providers and route entry pages
├── styles/          design tokens and global css
├── components/
│   ├── atoms/       smallest visual units
│   ├── molecules/   two or three atoms together
│   ├── organisms/   page sections, may fetch
│   ├── templates/   layout shells with slots
│   └── pages/       screen components under operations/<Name>/, own state and Parts/
├── services/        the only place that talks outside
├── config/          env and app constants
├── test/            test setup and render helper
```

| Folder | Put here | Do not put here |
|---|---|---|
| `app` | Next.js App Router `layout.tsx`, `providers.tsx`, `page.tsx` and nested route entries | business logic or component internals |
| `styles/tokens` | color, spacing, typography, radius, shadow, breakpoint | component styles |
| `components/atoms` | Icon, Text, Badge, Spinner | anything with API or state |
| `components/molecules` | Button, Input, FormField, PriceTag | page layout |
| `components/organisms` | Header, ProductCard, CartDrawer | route logic |
| `components/templates` | MainLayout, Modal, EmptyState | fetching |
| `components/pages` | one folder per screen, `Parts/` inside | another page |
| `services` | request, mapper, types, mock switch | React code |
| `config` | env parsing, constants | secrets |
| `test` | setup, custom render | product tests |

## Page folder

```
components/pages/operations/Dashboard/
├── Dashboard.Layout.tsx
├── Dashboard.Styles.module.css
├── Dashboard.Types.ts
├── Dashboard.Tests.ts
├── Dashboard.Services.ts
├── index.ts
```

A route entry in `src/app/` imports the page folder. A page without state drops `Slice` and `Saga`.

## Current build status

The Next.js scaffold is generated and builds with `pnpm build`.

| Area | Location | State |
| --- | --- | --- |
| App Router | `src/app/` | root layout, providers and `/` operations console entry |
| atoms | `components/atoms` | `Button`, `Badge` with tokens and tests markers |
| templates | `components/templates` | `MainLayout` |
| pages | `components/pages/operations` | `Dashboard` wired to live overview service |
| services | `services/http`, `services/dashboard` | real |
| tests | `vitest.config.ts`, `src/test` | vitest + Testing Library configured |

`docs/11-roadmap.md` lists what is still to wire, and `docs/04-components.md` has component registry rows.

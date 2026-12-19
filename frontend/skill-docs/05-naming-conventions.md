# Naming conventions

One table. No exceptions.

## Files

| Kind                | Pattern                                            | Example                                                             |
| ------------------- | -------------------------------------------------- | ------------------------------------------------------------------- |
| Component           | `X.Component.tsx`                                  | `Button.Component.tsx`                                              |
| Types               | `X.Types.ts`                                       | `Badge.Types.ts`                                                    |
| Tests               | `X.Tests.ts` or `X.Tests.tsx` when JSX is rendered | `Button.Tests.tsx`                                                  |
| Organism data       | `X.Service.ts`                                     | `KpiRow.Service.ts`                                                 |
| Page data           | `X.Services.ts`                                    | `Dashboard.Services.ts`                                             |
| Page shell          | `X.Layout.tsx`                                     | `Dashboard.Layout.tsx`                                              |
| Util                | `X.Utils.ts`                                       | `Temperature.Utils.ts`                                              |
| Util config         | `X.Config.ts`                                      | `Date.Config.ts`                                                    |
| Barrel              | `index.ts`                                         | `molecules/index.ts`                                                |
| Service module      | lowercase dotted                                   | `services/trucks/trucks.service.ts`                                 |
| Service tests       | lowercase `<domain>.Tests.ts`                      | `services/trucks/trucks.Tests.ts`                                   |
| Service types       | lowercase dotted                                   | `services/trucks/trucks.types.ts`                                   |
| Service mapper      | lowercase dotted                                   | `services/trucks/trucks.mapper.ts`                                  |
| Hook file           | `useX.ts` inside `hooks/useX/`                     | `hooks/useActor/useActor.ts`                                        |
| Hook tests          | `useX.Tests.ts` inside `hooks/useX/`               | `hooks/useDebouncedValue/useDebouncedValue.Tests.ts`                |
| Global UI store     | `<domain>.store.ts` inside `store/<domain>/`       | `store/alerts/alerts.store.ts`                                      |
| Store types         | `<domain>.types.ts` inside `store/<domain>/`       | `store/alerts/alerts.types.ts`                                      |
| Store tests         | `<domain>.Tests.ts` inside `store/<domain>/`       | `store/alerts/alerts.Tests.ts`                                      |
| Mock (temporary)    | lowercase dotted                                   | `mocks/trucks.mock.ts`                                              |
| Next.js route entry | lowercase framework file                           | `src/app/page.tsx`, `src/app/trucks/page.tsx`, `src/app/layout.tsx` |
| Next.js provider    | lowercase framework file                           | `src/app/providers.tsx`                                             |

Page folders drop `Services.ts` when they have no data, and drop `Parts/` when they have no page-local parts. No `X.Slice.ts` or `X.Saga.ts` files exist; server state uses TanStack Query, shared global UI state uses Zustand under `store/<domain>/`, and screen state uses hooks/local state per `frontend/skill-docs/07-state-management.md`.

## Folders

| Where             | Casing               | Example                                                 |
| ----------------- | -------------------- | ------------------------------------------------------- |
| Layer folders     | lowercase            | `atoms`, `molecules`, `organisms`, `templates`, `pages` |
| Component folders | PascalCase           | `Button`, `Badge`, `DataTable`                          |
| Page area folders | lowercase            | `operations`                                            |
| Screen folders    | PascalCase           | `Dashboard`, `Trucks`, `RescuePlanDetail`               |
| Service folders   | lowercase            | `services/dashboard`, `services/trucks`                 |
| Util folders      | lowercase            | `utils/temperature`                                     |
| Route segments    | lowercase kebab-case | `audit-logs`, `rescue-plans`, `emergencies`             |

## Why the suffixes exist

| Suffix       | Reason                                                          |
| ------------ | --------------------------------------------------------------- |
| `.Component` | the file that renders                                           |
| `.Layout`    | the page/screen shell                                           |
| `.Types`     | props and API shapes are readable without opening the component |
| `.Tests`     | a test sits next to its target                                  |
| `.Service`   | makes the data call obvious in a tree view                      |
| `.Services`  | page-level service wrapper over `services/`                     |

## Anti patterns

| Wrong                           | Right                                              |
| ------------------------------- | -------------------------------------------------- |
| `Button.tsx`                    | `Button.Component.tsx`                             |
| `Button.module.css`             | Tailwind utility classes in `Button.Component.tsx` |
| `components/button/index.tsx`   | `components/atoms/Button/index.ts`                 |
| `services/HttpService.ts`       | `services/http/http.service.ts`                    |
| `hooks/useActor.ts`             | `hooks/useActor/useActor.ts`                       |
| `components/Alerts.Store.ts`    | `store/alerts/alerts.store.ts`                     |
| `pages/Dashboard/Dashboard.tsx` | `pages/operations/Dashboard/Dashboard.Layout.tsx`  |
| `TruckPage.Component.tsx`       | `Trucks.Layout.tsx`                                |
| `src/app/TrucksPage.tsx`        | `src/app/trucks/page.tsx`                          |
| `Dashboard.Slice.ts`            | TanStack Query hook in the page/component          |

## Imports

| Rule                                      | Example                                            |
| ----------------------------------------- | -------------------------------------------------- |
| App alias, not deep relative paths        | `import { Button } from '@/components/atoms'`      |
| Layer barrel for cross-layer use          | `@/components/atoms`, `@/components/molecules`     |
| Relative only inside one component folder | `./Button.Types`                                   |
| Type-only imports marked                  | `import type { BadgeProps } from './Badge.Types'`  |
| HTTP only through the service boundary    | `@/services/http` imported only by domain services |

See `frontend/skill-docs/02-folder-structure.md` for folder placement and `frontend/skill-docs/05-naming-conventions.md` as the single naming reference.

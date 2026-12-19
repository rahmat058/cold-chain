# Contributing

The step list every feature follows, human or agent.

## Where does my code go

| I am adding                         | Layer        | Folder                                                              |
| ----------------------------------- | ------------ | ------------------------------------------------------------------- |
| a small visual unit                 | atom         | `src/components/atoms/X/`                                           |
| two or three atoms together         | molecule     | `src/components/molecules/X/`                                       |
| a page section, form, table or list | organism     | `src/components/organisms/X/`                                       |
| a page skeleton with slots          | template     | `src/components/templates/X/`                                       |
| a screen with a URL                 | page         | `src/components/pages/operations/X/` + `src/app/<segment>/page.tsx` |
| an API call                         | service      | `src/services/<domain>/`                                            |
| page-specific data wrapper          | page service | `pages/operations/X/X.Services.ts`                                  |
| temporary fixture                   | mock         | `src/mocks/<domain>.mock.ts`                                        |
| reusable or screen stateful logic   | hook         | `src/hooks/useX/`                                                   |
| shared global UI state              | store        | `src/store/<domain>/`                                               |
| a pure function                     | util         | `src/utils/<domain>/`                                               |
| a shared type                       | type         | `src/types/`                                                        |
| color/spacing/type token            | design token | `src/styles/tokens/`                                                |

## The ten steps

1. Read the task source of truth and search `frontend/skill-docs/04-components.md` first. If it exists, reuse it.
2. Pick one layer from the table above; check `frontend/skill-docs/01-architecture.md` import direction.
3. Copy the matching template from `frontend/skill-docs/templates/` (`atom`, `molecule`, `organism`, `page`, `service`, `query-state`, `form`, `test`).
4. Create the folder and files. Add the `index.ts` barrel; export from the layer barrel.
5. Write `X.Types.ts` before markup, aligned with `skills/api-spec-writer/API.md` request/response shapes. No `any`.
6. Route data through a service; only `services/http` calls axios. If the endpoint is not wired, use a temporary mock behind `X.Services.ts`, never inside a component.
7. For data screens, use TanStack Query (`useQuery`/`useMutation`) inside hooks under `src/hooks/useX/` and invalidate affected keys after mutations. Use Zustand (`src/store/`) only for small shared global UI state such as the notification alert badge count; never store server lists/details there. No Redux/slices/sagas.
8. For a route, add `src/app/<segment>/page.tsx` importing the page folder; mark it `"use client"` only when it needs hooks/state/query. Do not import another page.
9. Style with Tailwind CSS utility classes from the `@theme` tokens (no `.module.css` files, arbitrary hex or magic spacing). Use `cn()` from `@/utils/ClassNames.Utils` for conditional classes. Handle loading, empty, error, pending, conflict and filled states; use design guardrail `frontend/skill-docs/design-system-writer/DESIGN.md`.
10. Update registries (`frontend/skill-docs/04-components.md`, `06-services.md`, `10-mocks.md`, `11-roadmap.md`) and tests, review `frontend/skill-docs/13-review-checklist.md`, then run:
    `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

## Worked example: add the Trucks list screen

| Step | File                                                                      | Change                                                                                             |
| ---- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1    | `frontend/skill-docs/04-components.md`                                    | check for existing `DataTable`, `Badge`, `MainLayout`; plan `Trucks` page and any missing organism |
| 2    | layers                                                                    | page under `components/pages/operations/Trucks/`; organisms/atoms as needed                        |
| 3    | `frontend/skill-docs/templates/`                                          | copy page, organism/atom, service, query-state, test templates                                     |
| 4    | `components/pages/operations/Trucks/`                                     | `Trucks.Layout.tsx`, types, tests, services, `index.ts`; barrels updated                           |
| 5    | `Trucks.Types.ts` + `services/trucks/trucks.types.ts`                     | truck/temperature-zone types aligned with API spec — `3. Trucks`                                   |
| 6    | `services/trucks/trucks.service.ts`                                       | `listTrucks`, `createTruck`, `updateTruck` using `http`                                            |
| 7    | `Trucks.Layout.tsx`                                                       | TanStack Query list + filters; loading/empty/error/filled/pending/conflict states                  |
| 8    | `src/app/trucks/page.tsx`                                                 | thin Next.js route entry importing `.Trucks` page                                                  |
| 9    | `frontend/skill-docs/04-components.md`, `06-services.md`, `11-roadmap.md` | add/update rows; use `Badge` with label+icon for status                                            |
| 10   | checks                                                                    | review `13-review-checklist.md` and run checks in `frontend/`                                      |

## Suggestions for correct output

- Prefer reusing existing atoms/molecules/templates before adding new ones; keep components focused on one responsibility.
- Keep page/layout code thin; business rules, validation and capacity accounting stay in backend services and database.
- Use `frontend/skill-docs/03-design-tokens.md` Tailwind token utilities explicitly (for example `bg-brand-600`, `p-4`, `text-md`); never hardcode hex values or arbitrary spacing.
- Every mutation must call the real backend and refresh affected queries; show API conflict messages in plain language.
- Show status with label and/or icon, never color alone; meet accessibility labels/focus/keyboard requirements.
- Add test coverage/states with the component; do not leave only `it.todo` markers for newly completed code.
- Keep docs updated in the same change; if rules in `rules/scoped/frontend.md` and docs disagree, update both.

## Do not

| Do not                                         | Why                                                                         |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| call `axios`/`fetch` in a component            | only `services/http` owns the network boundary                              |
| import a page from a page                      | duplicated state, broken isolation                                          |
| add Redux/slices/sagas                         | TanStack Query + Zustand (small shared UI state) + hooks are the standard   |
| copy server lists/details into Zustand         | TanStack Query owns server state; Zustand is for small shared UI state only |
| hardcode a color or spacing                    | breaks design tokens and fails review                                       |
| create a `*.module.css` / styles file          | Tailwind utility classes are the project styling pattern                    |
| return fake success on failed backend mutation | violates assignment accuracy requirements                                   |
| skip a layer or registry row                   | next person builds a duplicate / review fails                               |
| add a folder without a barrel                  | imports get deep and brittle                                                |

## Definition of done

- [ ] folder and file names follow `frontend/skill-docs/05-naming-conventions.md`
- [ ] barrel added, layer barrel updated
- [ ] props/API types declared, no `any`, aligned with API spec
- [ ] data through service/TanStack Query, no direct API call in a component
- [ ] row added/updated in registries and roadmap
- [ ] design tokens and status/accessibility guardrails followed
- [ ] test file present with all main states (loading/empty/error/filled/pending/conflict)
- [ ] `frontend/skill-docs/13-review-checklist.md` reviewed and `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` pass

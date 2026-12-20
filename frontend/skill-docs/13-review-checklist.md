# Review checklist

Use this before a merge or before calling a task done.

## Structure

| Check                       | Fails when                                                                    |
| --------------------------- | ----------------------------------------------------------------------------- |
| layer folder correct        | an atom lives in `molecules/` or a page lives outside `pages/operations/`     |
| barrel present              | layer group, component, page area or page folder has no `index.ts`            |
| layer barrel updated        | new component not exported from `components/<layer>/index.ts`                 |
| import direction            | `atoms/` imports `organisms/`                                                 |
| no page-to-page import      | `Bookings` imports `Trucks` or `Dashboard` imports `Trucks`                   |
| route entry exists for page | page folder has no `src/app/<segment>/page.tsx` when screen is wired          |
| component filenames         | a component `.tsx` file is not `X.Component.tsx` or `X.Layout.tsx`            |
| page filenames              | a page `.tsx` file is not `X.Layout.tsx`                                      |
| test file present           | component or page folder has no `X.Tests.ts(x)`                               |
| no `any`                    | `.ts`/`.tsx` file contains `: any`, `as any` or `<any>`                       |
| no CSS Module file          | `*.module.css` or a separate stylesheet exists instead of Tailwind classes    |
| registry row                | component or page folder has no row in `frontend/skill-docs/04-components.md` |

## Naming

| Check            | Fails when                                                                |
| ---------------- | ------------------------------------------------------------------------- |
| component suffix | `Button.tsx` instead of `Button.Component.tsx`                            |
| style files      | `Button.module.css` instead of Tailwind classes in `Button.Component.tsx` |
| page files       | `Trucks.tsx` instead of `Trucks.Layout.tsx`                               |
| service module   | `services/HttpService.ts` instead of `services/http/http.service.ts`      |
| folder casing    | `Molecules/` instead of `molecules/`                                      |
| route segment    | `TrucksPage.tsx` instead of `src/app/trucks/page.tsx`                     |

## Typing and validation

| Check               | Fails when                                                                     |
| ------------------- | ------------------------------------------------------------------------------ |
| props in types file | inline `{ title: string }` in the component                                    |
| no `any`            | `any` in a prop, service or test                                               |
| API types aligned   | frontend contract differs from `skills/api-spec-writer/API.md`                 |
| form validation     | required fields/temperature/pallet rules not validated or error text not shown |

## Styling and design guardrails

| Check                     | Fails when                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Tailwind only             | a `*.module.css` file, inline `<style>`, or separate stylesheet is used                                      |
| mockup fidelity           | landing/dashboard button, shadow, spacing or radius differs from `landing.html` / `dashboard.html`           |
| mockup hexes              | brand/status colors use raw hex utilities instead of theme tokens (inline-SVG mockup attributes are allowed) |
| mockup sizing             | arbitrary sizes are invented instead of lifted from the HTML mockups                                         |
| class merging             | conditional classes joined by string concat instead of `cn()` from `@/utils/ClassNames.Utils`                |
| design guardrail followed | component ignores `frontend/skill-docs/03-design-tokens.md` or assignment `DESIGN.md`                        |
| charts                    | dashboard chart does not use Recharts or exposes no label/legend alternative                                 |
| status not color-only     | temperature/operation status shown only by color, no label/icon                                              |
| theme/focus               | dark variables break contrast or keyboard focus has no visible outline                                       |
| responsive behavior       | critical capacity/temperature hidden on mobile                                                               |

## Data and state

| Check                  | Fails when                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| server state home      | server list/detail data stored in Zustand/global store or copied into unrelated local state                      |
| global store scope     | Zustand store holds server lists/details or large data instead of small shared UI state (e.g. alert badge count) |
| hooks placement        | reusable/screen stateful logic left inline in the view instead of `src/hooks/useX/` with tests                   |
| TanStack Query usage   | page uses `useQuery`/`useMutation` with stable keys and invalidation on mutation                                 |
| real backend mutations | UI fakes success or returns mock data for failed backend mutation                                                |
| states covered         | loading, empty, error, filled, pending, conflict not all handled                                                 |
| conflict UX            | API conflict message not shown in plain language or no refresh after conflict                                    |
| pending action         | submit/approve/reject button not disabled while pending                                                          |
| network boundary       | component imports `http`/`axios` directly instead of service                                                     |

## Accessibility

| Check              | Fails when                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| image alt          | `<img>` without `alt` or without empty-alt for decorative mark                                                    |
| icon button        | icon-only button has no accessible name/tooltip                                                                   |
| form label         | input without label or error association                                                                          |
| keyboard           | dialog/drawer cannot be closed by `Esc` or focus is trapped lost                                                  |
| reduced motion/map | motion preference ignored or map has no non-map alternative                                                       |
| motion system      | landing motion bypasses `LazyMotion`/`MotionConfig`, imports `motion.*` under strict, or hides content without JS |

## Tests

| Check            | Fails when                                             |
| ---------------- | ------------------------------------------------------ |
| file exists      | component/page/service folder without `X.Tests.ts(x)`  |
| behavior covered | only happy-path `it.todo` remains for changed code     |
| states covered   | loading/empty/error/filled/pending/conflict not tested |
| suite green      | `pnpm test` fails                                      |

## Docs and registries

| Check            | Fails when                                                                |
| ---------------- | ------------------------------------------------------------------------- |
| registry         | new component folder has no row in `frontend/skill-docs/04-components.md` |
| service registry | new service has no row in `frontend/skill-docs/06-services.md`            |
| mocks            | temporary mock not documented in `frontend/skill-docs/10-mocks.md`        |
| roadmap          | wired screen not updated in `frontend/skill-docs/11-roadmap.md`           |
| route/docs       | new route not reflected in `frontend/skill-docs/08-routing.md`            |
| rules            | doc/rule conflict not updated together in the same change                 |

## Security and errors

| Check          | Fails when                                                                             |
| -------------- | -------------------------------------------------------------------------------------- |
| secrets        | `.env` or credentials committed/shown; only `.env.example` placeholders                |
| error exposure | raw stack traces, SQL, secrets or DB errors shown to user                              |
| client trust   | UI/client values treated as trusted capacity, totals, eligibility or scores            |
| structure      | this checklist not reviewed or `pnpm typecheck`, `pnpm test`, `pnpm build` not all run |

# Mocks

The assignment prototype has a real Express + PostgreSQL backend. **Mocks are only a temporary seam for screens not yet wired, never the final data source and never a fake success state.**

## Rules

| Rule                                                | Why                                             |
| --------------------------------------------------- | ----------------------------------------------- |
| One file per domain in `src/mocks/`                 | easy to find and delete                         |
| Typed with the API contract types                   | a shape change breaks the build, not the screen |
| No mock import inside `services/http`               | the network module stays honest                 |
| A page reads a mock through `X.Services.ts`         | swapping to the real call touches one file      |
| Delete the mock in the same change as the real call | no dead files                                   |
| Components never hold mock objects                  | the swap stays in the data layer                |
| Never fake success for a failed backend operation   | UI must show the real error/conflict            |

## Planned temporary mock files

| File                  | Data                                       |
| --------------------- | ------------------------------------------ |
| `trucks.mock.ts`      | truck rows with capacity/temperature zones |
| `bookings.mock.ts`    | booking rows and allocation results        |
| `emergencies.mock.ts` | emergency rows and affected cargo          |
| `rescue.mock.ts`      | rescue plan candidates, scores and reasons |
| `audit.mock.ts`       | audit log rows                             |
| `dashboard.mock.ts`   | overview KPIs for isolated layout work     |

These are not present today; existing ready services (`http`, `dashboard`) call the real backend. Create a mock only if an endpoint's backend phase is not implemented yet and a screen must be built in isolation. If the API returns `501 NOT_IMPLEMENTED`, show an error/unavailable state; do not silently replace it with fake data.

## Flow until the real call is wired

```
page Layout -> X.Services.ts -> src/mocks -> screen
```

## Flow after the backend supports the endpoint

```
page Layout -> X.Services.ts -> services/<domain> -> services/http -> Express /api
```

Only the middle of the chain changes. The page and its components do not change. Final UI mutations must call the real backend and refresh queries per `frontend/skill-docs/07-state-management.md`.

## Add a temporary mock

1. Add the typed fixture in `src/mocks/<domain>.mock.ts` using types aligned with `skills/api-spec-writer/API.md`.
2. Export from `src/mocks/index.ts` when more than one page needs it.
3. Read it from a page `X.Services.ts`, never from a component.
4. Add a note/status row in `frontend/skill-docs/06-services.md` and `frontend/skill-docs/11-roadmap.md`.
5. Replace it with the real service call and delete the mock in the same change.

## Never do

| Wrong                                       | Why                                  |
| ------------------------------------------- | ------------------------------------ |
| a mock object inside a component            | the swap is hidden in JSX            |
| a mock inside `services/http`               | network boundary gets corrupted      |
| a mock with `any`                           | the real shape is never checked      |
| returning mock data on failed real mutation | fake success violates the assignment |

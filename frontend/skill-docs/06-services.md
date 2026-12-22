# Service registry

Pages and components never call `http` or `axios` directly. They call their page `X.Services.ts` or a domain service under `src/services/<domain>/`.

| Folder                 | Entry                                                                                            | Endpoints                                                                                                                                                                                                 | Status |
| ---------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `services/http`        | `http.get/getWithMeta/post/patch/delete`, axios client, `ApiError`, `DeleteResult`               | base `/api` network boundary                                                                                                                                                                              | ready  |
| `services/dashboard`   | `getOverview`                                                                                    | `GET /api/dashboard/overview` (Dashboard page also aggregates trucks, bookings, emergencies lists through their services)                                                                                 | ready  |
| `services/trucks`      | `listTrucks`, `getTruck`, `createTruck`, `updateTruck`, `deleteTruck`                            | `/api/trucks`, `/api/trucks/:truckId` (`DELETE` returns `{ id }`; Trucks page + Emergency form truck picker)                                                                                              | ready  |
| `services/bookings`    | `createBooking`, `listBookings`, `getBooking`, `updateBooking`, `cancelBooking`, `deleteBooking` | `/api/bookings`, `/api/bookings/:bookingId` (`PATCH { shipment }`, `DELETE` returns `{ id }`), `/api/bookings/:bookingId/cancel` (Bookings page; create sends `Idempotency-Key`)                          | ready  |
| `services/emergencies` | `createEmergency`, `listEmergencies`, `getEmergency`, `updateEmergency`, `deleteEmergency`       | `/api/emergencies`, `/api/emergencies/:emergencyId` (`DELETE` returns `{ id }`; create sends `Idempotency-Key`; Emergencies list create/edit/delete + detail; RescuePlans page aggregates plan summaries) | ready  |
| `services/rescue`      | `generatePlan`, `listPlans`, `getPlan`, `approvePlan`, `rejectPlan`, `deletePlan`                | `/api/emergencies/:emergencyId/plan`, `/api/emergencies/:emergencyId/plans`, `/api/rescue-plans/:rescuePlanId`, `/approve`, `/reject`, `DELETE` returns `{ id }`                                          | ready  |
| `services/audit`       | `listAuditLogs`                                                                                  | `GET /api/audit-logs` (AuditLog page filters/pagination; audit log stays read-only append-only)                                                                                                           | ready  |
| `services/search`      | `searchGlobal(q)`                                                                                | `GET /api/search?q=term` returns `{ query, results }` with typed `SearchResult` items consumed by the global search palette                                                                               | ready  |

## Service boundary rules

- `services/http` is the only module that calls the network (axios). It sets the base URL from `config/env.ts` (`${NEXT_PUBLIC_API_URL}/api`), timeout, JSON headers and unwraps the success envelope `{ data, meta? }`.
- `services/http/http.service.ts` throws typed `ApiError` with `{ code, message, details }` from the standard error envelope. Never return raw axios/DB errors to components.
- Domain services use `http.get/getWithMeta/post/patch/delete` (endpoint path without `/api`; `getWithMeta` returns `{ data, meta }` for paginated lists; `delete` unwraps `{ data: { id } }` as the shared `DeleteResult` type), map API types to app types only when needed (`<domain>.mapper.ts`), and return typed promises — no `any`.
- Request/response types must stay aligned with `skills/api-spec-writer/API.md`. Types live beside the service (`<domain>.types.ts`), not in a catch-all folder.
- A page creates a thin `X.Services.ts` wrapper when it needs page-specific loading/mapping; it delegates to `services/<domain>`.
- Mutations must call the real backend. After success, the page/component invalidates or refetches affected TanStack Query keys; after failure, show a plain-language message/conflict and never fake success.
- If a temporary mock is required, it sits behind the page `X.Services.ts`/service boundary (`frontend/skill-docs/10-mocks.md`). Components never hold mock objects and `services/http` never imports mocks.
- No React, JSX or store imports inside `src/services/`.

## Adding a service

1. Confirm endpoint contract in `skills/api-spec-writer/API.md`.
2. Create `src/services/<domain>/` with `<domain>.types.ts`, `<domain>.service.ts`, optional `<domain>.mapper.ts`, `index.ts`.
3. Export from `src/services/index.ts`.
4. Add a row to this registry and a test marker/coverage per `frontend/skill-docs/09-testing.md`.
5. Wire the screen through `X.Services.ts` and TanStack Query per `frontend/skill-docs/07-state-management.md`.

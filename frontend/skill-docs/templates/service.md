# Template: service

Path: `src/services/<domain>/`

Files: `<domain>.types.ts`, `<domain>.service.ts`, optional `<domain>.mapper.ts`, `index.ts`

Rules: only `services/http` calls axios; domain services are React-free; types align with `skills/api-spec-writer/API.md`; no `any`; do not put mocks inside services/http. Add a colocated test (`<domain>.Tests.ts`) per `frontend/skill-docs/09-testing.md` and `frontend/skill-docs/05-naming-conventions.md`.

## <domain>.types.ts

```ts
export interface XQuery {
  page?: number
  limit?: number
  search?: string
}

export interface XItem {
  id: string
  name: string
}

export interface XListResponse {
  items: XItem[]
  total: number
}
```

## <domain>.service.ts

```ts
import { http } from '@/services/http'
import type { XItem, XListResponse, XQuery } from './<domain>.types'

export function listX(query: XQuery = {}): Promise<XListResponse> {
  return http.get<XListResponse>('/x', { params: query })
}

export function getX(id: string): Promise<XItem> {
  return http.get<XItem>(`/x/${id}`)
}

export function createX(payload: Omit<XItem, 'id'>): Promise<XItem> {
  return http.post<XItem>('/x', payload)
}
```

The `http` wrapper already prepends `/api/v1`, unwraps `{ data, meta? }` and throws typed `ApiError` for `{ error: { code, message, details } }`. Never return raw axios errors.

## <domain>.mapper.ts (only when API/app shapes differ)

```ts
import type { XItem } from './<domain>.types'

export function toXItem(api: XItem): XItem {
  return { ...api, name: api.name.trim() }
}
```

## index.ts

```ts
export * from './<domain>.service'
export type * from './<domain>.types'
```

Then add `export * from './<domain>'` to `src/services/index.ts` and add a row to `frontend/skill-docs/06-services.md`.

## Rules

| Rule                                                     | Why                                           |
| -------------------------------------------------------- | --------------------------------------------- |
| `http` only in `services/http`                           | one base URL, timeout, envelope/error mapping |
| return typed domain data                                 | no `any`/raw axios response leaks             |
| no React/JSX or store import                             | module stays testable                         |
| mock lives behind page `X.Services.ts` only if temporary | one switch point; deleted with real call      |
| tests mock `@/services/http`, never network              | deterministic service tests                   |

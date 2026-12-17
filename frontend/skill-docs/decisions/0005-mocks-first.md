# 0005 Mocks as a temporary seam

Status: Accepted
Date: 2026-12-12

## Context

ColdChain Pro has a real Express + PostgreSQL backend and a real Next.js operations console. During phased delivery, some backend endpoints may still return `501 NOT_IMPLEMENTED` while a screen needs layout work. The team needs a safe way to build isolated UI without turning mocks into the final data source or faking success.

## Decision

Mocks are optional and temporary, allowed only behind a page `X.Services.ts` (or domain service seam):

```
screen -> X.Services.ts -> src/mocks -> screen      # temporary isolation only
```

When the API endpoint lands, only the middle changes:

```
screen -> X.Services.ts -> services/<domain> -> services/http -> Express /api
```

Rules:

| Rule                                                | Why                                |
| --------------------------------------------------- | ---------------------------------- |
| mocks are typed with the API contract interface     | shape drift fails the build        |
| one mock file per domain                            | easy to find/delete                |
| component never reads a mock                        | swap stays in the data layer       |
| mock deleted in the same change as real call        | no dead data                       |
| failed real mutation never returns mock success     | UI must show real errors/conflicts |
| `501 NOT_IMPLEMENTED` shows error/unavailable state | honest scaffold behavior           |

## Consequences

| Good                                                   | Cost                                              |
| ------------------------------------------------------ | ------------------------------------------------- |
| UI states/layout can be built before an endpoint lands | fixture types can drift from API                  |
| loading/empty/error states exist early                 | temporary files must be maintained until replaced |
| backend remains the single source of truth             | final click-through must use real API             |

## Alternatives rejected

| Option                                 | Why not                                                |
| -------------------------------------- | ------------------------------------------------------ |
| hardcoded arrays in components         | swap touches many files                                |
| wait for all backend phases            | no frontend feedback until late                        |
| in-memory fake server as final backend | violates assignment real API + PostgreSQL requirements |

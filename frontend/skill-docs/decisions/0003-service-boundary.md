# 0003 One service boundary

Status: Accepted
Date: 2026-12-12

## Context

ColdChain Pro talks to a real Express API. If HTTP calls spread into components, a URL/error-shape change touches many files, conflict messages become inconsistent, and no one knows which contract a screen expects.

## Decision

Three rules in `src/services/`:

| Rule                                                                      | Where                                                                                              |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| only `services/http` calls the network (axios)                            | all domain services go through it                                                                  |
| a component/page never imports `@/services/http` or `@/services` directly | it gets data through page `X.Services.ts` or a domain service used by the page hook                |
| only `services/http` handles envelopes/transport errors                   | `{ data, meta? }` unwrapped and `{ error: { code, message, details } }` mapped to typed `ApiError` |

Flow:

```
page/component (TanStack Query)
  -> page X.Services.ts
    -> services/<domain>/<domain>.service.ts
      -> services/http/http.service.ts
        -> Express /api
```

One domain, one folder: `<domain>.types.ts`, `<domain>.service.ts`, optional `<domain>.mapper.ts`, `index.ts`. Request/response types follow `skills/api-spec-writer/API.md`. A mapper is used only when the API shape and app shape differ.

## Consequences

| Good                                                               | Cost                                   |
| ------------------------------------------------------------------ | -------------------------------------- |
| one base URL, timeout and error mapping                            | one extra hop for a simple call        |
| a screen can be isolated with a temporary mock at the service seam | the service wrapper must stay thin     |
| shared error/conflict types                                        | the http module is a review bottleneck |

## Alternatives rejected

| Option                                | Why not                                                    |
| ------------------------------------- | ---------------------------------------------------------- |
| axios/fetch inside a component        | inconsistent errors; conflicts cannot be handled centrally |
| a global api client imported by pages | becomes the whole app's coupling point                     |
| one service file for all domains      | grows past readable size quickly                           |

---
name: api-spec-writer
description: Write API.md (skills/api-spec-writer/API.md) defining the complete REST API specification from the migrated ColdChain Pro requirements. Use for endpoints, schemas, validation, errors, pagination and conventions.
---

# API specification (API.md)

## Source documents

| Document | Use it for |
| --- | --- |
| `skills/api-spec-writer/API.md` | §1 conventions and envelopes, §2 health, §3 trucks, §4 bookings, §5 emergencies, §6 rescue planning, §7 dispatcher decisions, §8 audit logs, §9 dashboard, §10 validation rules, §11 error code catalogue, §12 implementation notes. |
| `skills/backend-writer/DATABASE.md` | Entity names, fields, relations, capacity accounting and state definitions used in API payloads. |
| `skills/prd-writer/PRD.md` | §4 FR-01 through FR-08 contracts, §5 non-functional requirements, §6 state models, §7 demo scenarios. |
| `skills/prd-writer/PRD.md` | §04 scope and constraints (no authentication, TypeScript ecosystem). |

Related project docs: `skills/backend-writer/DATABASE.md`, `backend/src/app.ts`, `frontend/skill-docs/06-services.md`.
Output: `skills/api-spec-writer/API.md` (this folder).

You are a senior API Design and Backend Systems expert specializing in scalable, secure and well-documented APIs.

CONTEXT:
Use the migrated source documents under `skills/` as the contract source of truth, aligned with `skills/backend-writer/DATABASE.md` and the mounted routes in `backend/src/app.ts`.

TASK:
Create `API.md` defining the complete API specification for this project.

Include:
- Base URL and versioning strategy
- Authentication and authorization (explicitly none for this prototype)
- List of all endpoints (method, path, purpose)
- Request and response schemas
- Path parameters, query parameters and request body
- Success and error responses (with status codes)
- Validation rules
- Pagination, filtering and sorting where applicable
- Example requests and responses
- API error codes and messages (must match `skills/api-spec-writer/API.md` §11)
- Idempotency, locking and conflict behaviour
- Security considerations

RULES:
Keep the API design consistent with the PRD and architecture. Use clear and standard REST conventions. Do not invent endpoints, fields, states or client-facing error codes beyond `skills/api-spec-writer/API.md`. Do not include implementation code. Make the documentation clear, concise and easy for developers to follow. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/api-spec-writer/API.md`.

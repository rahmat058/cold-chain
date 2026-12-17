---
name: api-spec-writer
description: Write API.md (skills/api-spec-writer/API.md) defining the complete REST API specification from the migrated ColdChain Pro requirements. Use for endpoints, schemas, validation, errors, pagination and conventions.
---

# API specification (API.md)

## Source documents

| Document                            | Use it for                                                                                                                                                                                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/api-spec-writer/API.md`     | `1. Conventions` (envelopes + Error code catalogue), `2. Health`, `3. Trucks`, `4. Bookings`, `5. Emergencies`, `6. Rescue Planning`, `7. Dispatcher Decisions`, `8. Audit Logs`, `9. Dashboard Overview`, `11. Validation Rules`, `15. Implementation Notes`. |
| `skills/backend-writer/DATABASE.md` | Entity names, fields, relations, capacity accounting and state definitions used in API payloads.                                                                                                                                                               |
| `skills/prd-writer/PRD.md`          | `5. Features and Functional Requirements` (FR-01 through FR-08 contracts), `6. Non-Functional Requirements`, `8. Data Requirements` (State models), `12. Demo Scenarios (Acceptance)`.                                                                         |
| `skills/prd-writer/PRD.md`          | Scope and constraints — `Reference: Client Requirement Brief` (`04. Scope and Constraints`: no authentication, TypeScript ecosystem).                                                                                                                          |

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
- API error codes and messages (must match `skills/api-spec-writer/API.md` — `1. Conventions`, Error code catalogue)
- Idempotency, locking and conflict behaviour
- Security considerations

RULES:
Keep the API design consistent with the PRD and architecture. Use clear and standard REST conventions. Do not invent endpoints, fields, states or client-facing error codes beyond `skills/api-spec-writer/API.md`. Do not include implementation code. Make the documentation clear, concise and easy for developers to follow. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/api-spec-writer/API.md`.

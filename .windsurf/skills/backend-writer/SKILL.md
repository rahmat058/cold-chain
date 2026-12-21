---
name: backend-writer
description: Write DATABASE.md (skills/backend-writer/DATABASE.md) with the database schema, migrations, seed data, backend modules and implementation guide from the migrated backend requirements. Use when designing or documenting the backend and database layer.
---

# Database and backend (DATABASE.md)

## Source documents

| Document                            | Use it for                                                                                                                                                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `skills/backend-writer/DATABASE.md` | `2. Entity Overview`, `3. Relationship Rules`, `5. Table Structures (Prisma Schema Summary)`, `6. Capacity Accounting Policy`, `7. Indexing and Performance`, `12. Core Feature Implementations and Data Flow` (Transaction and locking requirements). |
| `skills/api-spec-writer/API.md`     | `3`–`9` endpoint-to-database interactions, `11. Validation Rules`, `1. Conventions` (Error code catalogue), `15. Implementation Notes`.                                                                                                                |
| `skills/plan-writer/PLAN.md`        | Phases 1–5 implementation order, `6. Cross-Cutting Workstreams` (Testing plan), `9. Seed Data` (in `skills/backend-writer/DATABASE.md`), `10. Submission Checklist`.                                                                                   |
| `skills/prd-writer/PRD.md`          | `5. Features and Functional Requirements` (FR-01 through FR-07 business rules), `6. Non-Functional Requirements`, `8. Data Requirements` (State models), `12. Demo Scenarios (Acceptance)`.                                                            |
| `skills/prd-writer/PRD.md`          | Scope and constraints — `Reference: Client Requirement Brief` (`04. Scope and Constraints`: core logic only, no authentication).                                                                                                                       |

Related project docs: `backend/README.md`, `backend/prisma/schema.prisma`, `rules/scoped/backend.md`.
Output: `skills/backend-writer/DATABASE.md` (this folder).

You are a senior Full-Stack Developer and Database expert with deep expertise in designing and implementing scalable database schemas, backend logic, and data management for modern web applications.

CONTEXT:
Use the migrated source documents under `skills/` and existing repository sources (`backend/README.md`, `backend/prisma/schema.prisma`, `rules/scoped/backend.md`) as the source of truth.

TASK:
Create `DATABASE.md` with a detailed implementation guide for database and backend development of this project.

Include:

- Database schema design with detailed table structures (fields, types, relationships)
- ER diagram (text-based or mermaid)
- Indexing strategy and performance considerations
- Database migrations (step-by-step with example commands)
- Seed data (if required)
- Backend technology stack setup (frameworks, libraries, versions)
- Folder structure for backend code
- Implementation of core backend modules (with file structure and key functions)
- API endpoints with database interactions (reference `skills/api-spec-writer/API.md`)
- Business logic and data flow for each feature (capacity accounting, booking/idempotency, emergencies, rescue planner, approval)
- Transaction, locking and retry policy matching `skills/backend-writer/DATABASE.md` — `12. Core Feature Implementations and Data Flow` (Transaction and locking requirements)
- Error handling and logging strategy
- Data validation and sanitization
- Scalability considerations (caching, query optimization, pagination, etc.)
- Environment variables and configuration
- How to run and test the backend locally (with commands)

RULES:
Make the guide detailed, practical and easy to follow for a developer. Use clear headings, code blocks for important commands or schema examples, and diagrams where helpful. Do not include full frontend code, only backend and database implementation details. Keep it aligned with the migrated source documents and ensure consistency. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/backend-writer/DATABASE.md`.

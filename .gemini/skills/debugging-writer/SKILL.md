---
name: debugging-writer
description: Write DEBUGGING.md (skills/debugging-writer/DEBUGGING.md) with a troubleshooting playbook from the migrated ColdChain Pro requirements and project docs. Use for frontend/backend/database/Docker errors, logs and checklists.
---

# Debugging playbook (DEBUGGING.md)

## Source documents

| Document                            | Use it for                                                                                                                                                                                                                                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/plan-writer/PLAN.md`        | `3. Task Breakdown by Phase` (build phases and exit criteria), `6. Cross-Cutting Workstreams` (Error Handling and Observability: typed error class, one middleware, stable codes, request logs, no secrets, health/readiness, no swallowed transaction errors), `11. Known Prototype Limitations to Disclose`. |
| `skills/api-spec-writer/API.md`     | `1. Conventions` (error envelope/status codes), `3`–`9` endpoint conflict behaviour, `11. Validation Rules`, `1. Conventions` (Error code catalogue), `15. Implementation Notes`.                                                                                                                              |
| `skills/backend-writer/DATABASE.md` | `1. Database Overview` (database setup), `6. Capacity Accounting Policy`, `12. Core Feature Implementations and Data Flow` (transaction/locking requirements: deadlocks, serialization retries, sorted lock order).                                                                                            |
| `skills/prd-writer/PRD.md`          | `6. Non-Functional Requirements`, `12. Demo Scenarios (Acceptance)`, `11. MVP Scope, Out of Scope and Success Criteria`, `13. Assumptions and Open Decisions`.                                                                                                                                                 |
| `skills/prd-writer/PRD.md`          | Scope constraints and single-command Docker execution, submission requirements — `Reference: Client Requirement Brief` (`04. Scope and Constraints`, `05. Submission Requirements`).                                                                                                                           |

Related project docs: `skills/testing-writer/TESTING.md`, `skills/setup-guide-writer/SETUP.md`, `skills/integrations-writer/INTEGRATIONS.md`, `backend/README.md`, `frontend/skill-docs/`.
Output: `skills/debugging-writer/DEBUGGING.md` (this folder).

You are a senior Full-Stack Developer and Debugging expert with deep experience in identifying and fixing issues in modern web applications, including frontend, backend, database, integrations and deployment environments.

CONTEXT:
Use the migrated source documents under `skills/` as the source of truth. There is no authentication, no MCP and no external service integration to debug in this prototype; focus on the prototype's frontend, Express/Prisma backend, PostgreSQL, Docker startup and deterministic rescue planner.

TASK:
Create `DEBUGGING.md` with a detailed guide for debugging and troubleshooting common issues in this project.

Include:

- Common issues and errors (frontend, backend, database, Docker/startup, background jobs none)
- Error messages with causes and step-by-step solutions, using documented error codes from `skills/api-spec-writer/API.md` — `1. Conventions` (Error code catalogue)
- How to read and interpret logs (app HTTP logs, database logs, Prisma errors, container logs)
- Debugging tools and techniques (browser dev tools, API testing tools, Prisma tooling, IDE debugging, Docker logs)
- Environment-specific debugging (local, Docker Compose, fresh volume startup)
- Database debugging (connection issues, migrations, seed idempotency, transaction deadlocks/locks, capacity mismatches)
- Performance debugging (slow queries, N+1, capacity query, API latency)
- Step-by-step troubleshooting flow (identify -> isolate -> fix -> verify)
- Common edge cases and how to handle them (conflicting approvals, idempotency replay, rollback, incomplete rescue, missing location/ETA)
- Debugging checklist for each major feature (FR-01 through FR-08)
- Best practices to prevent common issues and known limitations to monitor

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, tables, example error logs, commands and small snippets where helpful. Do not include full project code. Keep it aligned with the migrated source documents and content in English. Keep the migrated requirement content intact.

OUTPUT:
Return only clean Markdown ready to save as `skills/debugging-writer/DEBUGGING.md`.

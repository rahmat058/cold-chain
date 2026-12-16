---
name: testing-writer
description: Write TESTING.md (skills/testing-writer/TESTING.md) covering test strategy, unit/API/integration/concurrency/UI/database testing from the migrated ColdChain Pro requirements and project docs.
---

# Testing and QA (TESTING.md)

## Source documents

| Document | Use it for |
| --- | --- |
| `skills/plan-writer/PLAN.md` | §4 phase exit criteria, §6 testing plan (unit tests, real PostgreSQL integration tests, concurrent last-slot example), §7 seed data, §10 submission checklist. |
| `skills/prd-writer/PRD.md` | §4 FR-01 through FR-08 acceptance criteria, §5 non-functional requirements, §7 demo scenarios A–G, §8 success criteria. |
| `skills/api-spec-writer/API.md` | §1 envelopes/status codes, §3–§9 endpoint contract checks, §10 validation rules, §11 error code catalogue, §12 implementation notes. |
| `skills/backend-writer/DATABASE.md` | §4 capacity accounting, §5 schema constraints, §7 capacity query, §8 indexes, §9 transaction and locking requirements. |
| `skills/prd-writer/PRD.md` | §04 TypeScript mandate and core logic scope, §05 submission requirements. |

Related project docs: `skills/prd-writer/PRD.md`, `skills/features-writer/FEATURES.md`, `backend/README.md`, `rules/scoped/backend.md`, `frontend/skill-docs/09-testing.md`.
Output: `skills/testing-writer/TESTING.md` (this folder).

You are a senior Full-Stack Developer and QA expert with deep expertise in testing modern web applications, including functional, integration, performance and security testing following industry best practices.

CONTEXT:
Use the migrated source documents under `skills/` as the source of truth. Concurrency, locking and transaction behavior must be verified against real PostgreSQL, never SQLite or mocks. Do not rely on in-memory state for idempotency or capacity.

TASK:
Create `TESTING.md` with a detailed testing and QA guide for this project.

Include:
- Overall testing strategy (unit, route/API, real PostgreSQL integration/concurrency, UI, security, database)
- Test environment setup (local, Docker, test database)
- Testing tools and frameworks (Vitest, Supertest, Testing Library)
- Unit testing guide (temperature compatibility, capacity calculation, allocation distribution, planner eligibility/scoring/tie-breaks, canonical hashing, state transitions)
- API testing guide with example requests and expected envelopes/errors
- Integration testing guide against real PostgreSQL
- Demo scenario mapping for scenarios A–G (split booking, atomic rollback, concurrent last-slot booking, idempotency replay, key reuse conflict, cooling failure rescue, conflicting approvals)
- UI/UX testing checklist (states, pending actions, conflicts, accessibility)
- Performance and security testing (validation, no secrets/stack traces/SQL leakage)
- Database testing (migrations, constraints, seed idempotency, capacity invariants)
- Test data (deterministic seed and how to reset/setup)
- Test case list per feature
- Bug reporting template with severity levels
- CI expectations and how to run all tests locally with commands
- Test coverage goals and known limitations or areas to monitor

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, tables, example commands and small snippets where helpful. Do not include full test code files. Keep it aligned with the migrated source documents and content in English. Keep the migrated requirement content intact.

OUTPUT:
Return only clean Markdown ready to save as `skills/testing-writer/TESTING.md`.

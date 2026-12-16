---
name: integrations-writer
description: Write INTEGRATIONS.md (skills/integrations-writer/INTEGRATIONS.md) documenting the no-external-integrations boundary and safe future integration steps from the migrated ColdChain Pro requirements.
---

# External integrations (INTEGRATIONS.md)

## Source documents

| Document | Use it for |
| --- | --- |
| `skills/prd-writer/PRD.md` | §1 Out of scope list (real ERP, IoT connectivity, paid LLM APIs, live GPS/routing/traffic, payments, notifications, Redis, message brokers, microservices); §5 portability/no paid API keys requirement; §7 demo scenarios (manual emergencies, no external dispatch). |
| `skills/plan-writer/PLAN.md` | §2 no Redis/BullMQ/microservices/paid AI API; §11 known prototype limitations (no real IoT/ERP, no live GPS/ETA, no real dispatch provider). |
| `skills/prd-writer/PRD.md` | §04 core logic only, no external AI API key required, single-command Docker execution. |
| `skills/api-spec-writer/API.md` | §1 no authentication; §6 rescue planning is a local heuristic; §9 dashboard is derived from database state. |
| `skills/backend-writer/DATABASE.md` | §1 single PostgreSQL database and §4 internal capacity accounting boundary. |

Related project docs: `skills/prd-writer/PRD.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/api-spec-writer/API.md`.
Output: `skills/integrations-writer/INTEGRATIONS.md` (this folder).

You are a senior Full-Stack Developer and Integration expert with deep experience in connecting external APIs, third-party services and tools for modern web applications.

CONTEXT:
Use the migrated source documents under `skills/` as the source of truth. ColdChain Pro has no external third-party integrations; authentication, real ERP/IoT/GPS, payments, notifications and external AI are explicitly out of scope.

TASK:
Create `INTEGRATIONS.md` documenting the integrations boundary for this project.

Include:
- List of all external services referenced by the assignment, each marked not integrated and out of scope with its source reason
- Internal runtime connections only (browser -> HTTP API -> PostgreSQL; Docker Compose networking)
- The required env vars (database connection, CORS, ports) with safe placeholder examples
- Error handling, retry and idempotency boundary for the local system
- Security practices: secrets in environment variables only, never commit `.env`
- Testing verification for internal connections
- How to add a new integration safely in the future, including updating assignment/project docs and security review
- Troubleshooting common issues

RULES:
Make the document practical, detailed and easy to follow for a developer. Do not invent integrations or credentials. Keep it aligned with the migrated source documents and all content in English. Keep the migrated requirement content intact.

OUTPUT:
Return only clean Markdown ready to save as `skills/integrations-writer/INTEGRATIONS.md`.

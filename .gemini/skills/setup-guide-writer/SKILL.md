---
name: setup-guide-writer
description: Write SETUP.md (skills/setup-guide-writer/SETUP.md) with beginner-friendly local setup instructions from the migrated project docs. Use for prerequisites, installation, environment variables, database, verification and troubleshooting.
---

# Local setup guide (SETUP.md)

## Source documents

| Document                            | Use it for                                                                                                                                                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/prd-writer/PRD.md`          | TypeScript ecosystem and single-command Docker execution (no manual local setup after `git pull`), submission requirements — `Reference: Client Requirement Brief` (`04. Scope and Constraints`, `05. Submission Requirements`). |
| `skills/plan-writer/PLAN.md`        | Phase 0 (project setup), Phase 1 (database/seed/migrations), Phase 7 (Docker and clean-volume test), `6. Cross-Cutting Workstreams` (Error handling and observability), `10. Submission Checklist`.                              |
| `skills/backend-writer/DATABASE.md` | `1. Database Overview` (PostgreSQL/Prisma choices), `5. Table Structures (Prisma Schema Summary)`, `12. Core Feature Implementations and Data Flow` (Transaction and locking requirements relevant to local PostgreSQL).         |
| `skills/api-spec-writer/API.md`     | `1. Conventions` (base path/envelopes), `2. Health` and readiness endpoints used to verify the API.                                                                                                                              |
| `skills/prd-writer/PRD.md`          | `6. Non-Functional Requirements` (deployment and portability), `11. MVP Scope, Out of Scope and Success Criteria` (success criteria).                                                                                            |

Related project docs: `skills/plan-writer/PLAN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `backend/README.md`, `README.md`, `.env.example`, `docker-compose.yml`.
Output: `skills/setup-guide-writer/SETUP.md` (this folder).

You are a senior Full-Stack Developer and DevOps expert with deep experience in setting up modern, scalable and production-ready projects.

CONTEXT:
Use the migrated source documents under `skills/` and the repository's setup files (`README.md`, `.env.example`, `docker-compose.yml`, `backend/README.md`) as the source of truth. The exact top-level command must be `docker compose up --build` from the repository root.

TASK:
Create `SETUP.md` with complete step-by-step project setup instructions for this project.

Include:

- Prerequisites (software, tools, versions)
- Recommended development environment setup
- Tech stack installation steps (frontend, backend, database)
- Clone repository and folder structure explanation
- Environment variables setup (`.env` files with safe placeholder examples)
- Database setup, migrations and seed steps
- API setup and local development configuration
- How to run the project locally and with the single Docker command
- How to verify that everything is working (health, readiness, checks, demo flows)
- Common setup issues and troubleshooting tips
- Reminder never to commit `.env`, secrets or local database volumes

RULES:
Make the setup guide beginner-friendly, clear and easy to follow. Use proper headings, code blocks for commands, and short explanations. Do not include actual implementation code (only commands and configuration instructions). Keep it aligned with the migrated source documents and repository decisions. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/setup-guide-writer/SETUP.md`.

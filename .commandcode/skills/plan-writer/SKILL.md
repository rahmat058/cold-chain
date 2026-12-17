---
name: plan-writer
description: Write PLAN.md (skills/plan-writer/PLAN.md) with a phased implementation plan from the migrated ColdChain Pro project docs. Use for phases, task breakdown, dependencies, milestones, priorities and testing/deployment steps.
---

# Implementation plan (PLAN.md)

## Source documents

| Document                            | Use it for                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/plan-writer/PLAN.md`        | Requirement source `Reference: Implementation Plan` and current primary sections `1. Goal and Strategy`, `2. Phases Overview`, `3. Task Breakdown by Phase`, `6. Cross-Cutting Workstreams` (Testing plan, Error handling and observability), `9. AI Coding Agent Workflow`, `10. Submission Checklist`, `11. Known Prototype Limitations to Disclose`. |
| `skills/prd-writer/PRD.md`          | Deadline, expected effort, TypeScript mandate, single-command Docker mandate, scope and constraints, submission requirements — `Reference: Client Requirement Brief` (`04. Scope and Constraints`, `05. Submission Requirements`).                                                                                                                      |
| `skills/prd-writer/PRD.md`          | `5. Features and Functional Requirements` (FR-01 through FR-08), `6. Non-Functional Requirements`, `8. Data Requirements` (State models), `12. Demo Scenarios (Acceptance)`, `11. MVP Scope, Out of Scope and Success Criteria`.                                                                                                                        |
| `skills/api-spec-writer/API.md`     | Endpoint/contract milestones and implementation notes used to sequence API work.                                                                                                                                                                                                                                                                        |
| `skills/backend-writer/DATABASE.md` | Schema, migration, capacity-accounting and transaction milestones.                                                                                                                                                                                                                                                                                      |

Related project docs: `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/agents-writer/AGENTS.md`.
Output: `skills/plan-writer/PLAN.md` (this folder).

You are a senior Technical Project Manager and Full-Stack Developer with deep experience in planning and executing scalable software projects from documentation to production.

CONTEXT:
Use the migrated source documents under `skills/` as the planning source of truth, plus the related project docs.

TASK:
Create `PLAN.md` with a detailed, step-by-step implementation plan for this project.

Include:

- Overall project timeline and phases (follow `skills/plan-writer/PLAN.md` phases 0–7)
- Breakdown of tasks by module/feature
- Dependencies between tasks
- Recommended tech stack and tools to use
- Milestones and deliverables for each phase
- Estimated effort or priority for each task (e.g., High / Medium / Low)
- Database and backend setup steps
- Frontend setup and UI implementation steps
- API development and integration steps
- Testing, deployment and production readiness steps
- Acceptance criteria for demo scenarios A–G

RULES:
Make the plan practical, realistic and easy to follow. Use clear headings and structured format (phases, tasks, checklists). Keep technical details appropriate for a developer. Do not include code implementation, only the execution plan. Align all tasks with the requirements in the migrated source documents. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/plan-writer/PLAN.md`.

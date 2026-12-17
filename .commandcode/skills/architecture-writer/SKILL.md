---
name: architecture-writer
description: Write ARCHITECTURE.md (skills/architecture-writer/ARCHITECTURE.md) describing how ColdChain Pro is built from the migrated requirement docs. Use for stack choices, module boundaries, data flow, API, env, errors, security, testing and deployment.
---

# System architecture (ARCHITECTURE.md)

## Source documents

| Document                                             | Use it for                                                                                                                                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/prd-writer/PRD.md`                           | Scope and constraints (TypeScript ecosystem, core logic only, no authentication, one-command Docker), submission expectations — `Reference: Client Requirement Brief` (`04. Scope and Constraints`, `05. Submission Requirements`). |
| `skills/plan-writer/PLAN.md`                         | `2. Phases Overview`, `3. Task Breakdown by Phase`, `6. Cross-Cutting Workstreams` (Error handling and observability), `9. AI Coding Agent Workflow`, `11. Known Prototype Limitations to Disclose`.                                |
| `skills/prd-writer/PRD.md`                           | `1. Product Overview` (goals and out-of-scope list), `5. Features and Functional Requirements`, `6. Non-Functional Requirements`, `8. Data Requirements` (State models).                                                            |
| `skills/api-spec-writer/API.md`                      | `1. Conventions` (API conventions/envelopes), `11. Validation Rules`, `1. Conventions` (Error code catalogue), `15. Implementation Notes`.                                                                                          |
| `skills/backend-writer/DATABASE.md`                  | `1. Database Overview` (database choices), `6. Capacity Accounting Policy`, `12. Core Feature Implementations and Data Flow` (Transaction and locking requirements).                                                                |
| `frontend/skill-docs/design-system-writer/DESIGN.md` | Frontend visual/platform constraints referenced by the architecture.                                                                                                                                                                |

Related project docs: `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `rules/`, `frontend/skill-docs/`, `backend/README.md`.
Output: `skills/architecture-writer/ARCHITECTURE.md` (this folder).

You are a senior Software Architect specializing in secure, scalable and maintainable applications.

CONTEXT:
Use the migrated source documents under `skills/` as the requirement source of truth, plus `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `rules/`, `frontend/skill-docs/` and `backend/README.md`. Where the assignment allows freedom, document the repository's chosen stack rather than inventing a second one.

TASK:
Create `ARCHITECTURE.md` defining exactly how this product should be built.

Include:

- Recommended tech stack with reasoning
- Frontend/backend architecture
- Data flow
- Folder structure
- Database interaction
- Authentication/authorization (explicitly state it is out of scope)
- API architecture
- External services (state the prototype has none)
- AI architecture if needed (state the rescue planner is deterministic local logic, not an LLM)
- Environment configuration
- Error handling
- Security boundaries
- Testing and deployment approach

RULES:
Choose the simplest reliable architecture. Avoid unnecessary dependencies, microservices or infrastructure. Separate MVP requirements from future scalability. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/architecture-writer/ARCHITECTURE.md`.

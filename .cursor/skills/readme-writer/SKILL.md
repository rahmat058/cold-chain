---
name: readme-writer
description: Write README.md (skills/readme-writer/README.md) for ColdChain Pro with overview, features, stack, setup, configuration, API summary, agents overview, usage, roadmap and license. Use the migrated requirements under skills/.
---

# Project README (README.md)

## Source documents

| Document                            | Use it for                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/prd-writer/PRD.md`          | Scope and constraints, single-command Docker execution, submission requirements: put `docker compose up --build` at the top of `README.md`, list AI coding agent(s) used, submit the public repository link and preserve `git-log.md` — `Reference: Client Requirement Brief` (`04. Scope and Constraints`, `05. Submission Requirements`). |
| `skills/prd-writer/PRD.md`          | `1. Product Overview` (overview/goals), `11. MVP Scope, Out of Scope and Success Criteria`, `5. Features and Functional Requirements`, `6. Non-Functional Requirements`, `12. Demo Scenarios (Acceptance)`, `13. Assumptions and Open Decisions`.                                                                                           |
| `skills/plan-writer/PLAN.md`        | `1. Goal and Strategy`, `2. Phases Overview`, `6. Cross-Cutting Workstreams` (Testing plan), `10. Submission Checklist`, `11. Known Prototype Limitations to Disclose`.                                                                                                                                                                     |
| `skills/api-spec-writer/API.md`     | `1. Conventions`, `2. Health`, `3`–`9` endpoint summary, `1. Conventions` (Error code catalogue).                                                                                                                                                                                                                                           |
| `skills/backend-writer/DATABASE.md` | `2. Entity Overview`, `6. Capacity Accounting Policy`, `7. Indexing and Performance`, `12. Core Feature Implementations and Data Flow` (transaction/locking guarantees summarised in the overview).                                                                                                                                         |

Related project docs: the documentation set under `skills/*/`, `rules/`, `frontend/skill-docs/`, `backend/README.md`, `git-log.md`.
Output: `skills/readme-writer/README.md` (this folder). The evaluator-facing `README.md` at the repository root must always keep the single Docker build/run command at the top and list the AI coding agent(s) used, per `skills/prd-writer/PRD.md` — `Reference: Client Requirement Brief` (`05. Submission Requirements`).

You are a senior Technical Writer and Educator with deep knowledge in creating clear, beginner-friendly and structured documentation.

CONTEXT:
Use the migrated source documents under `skills/` as the requirement source of truth, plus the project documentation set under `skills/*/` and repository facts.

TASK:
Create `README.md` for this project with complete documentation.

Include:

- Project overview and purpose
- Key features
- Tech stack (from PRD and ARCHITECTURE)
- Folder structure with brief explanation
- Setup and installation steps
- How to run the project (development and production)
- Configuration and environment variables
- Database setup
- API list (summary from `skills/api-spec-writer/API.md`)
- AI agents overview (coding agents used + no runtime agents)
- Usage instructions and demo workflows
- Contributing guidelines
- Future improvements / roadmap
- License section
- Known limitations and any other important details a developer needs to know

RULES:
Keep the documentation clear, well-structured and beginner-friendly. Use proper Markdown formatting with headings, subheadings and bullet points. Be concise but complete. Do not include implementation code. Make it easy for anyone to understand and start working on the project. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/readme-writer/README.md`.

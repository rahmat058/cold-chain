---
name: features-writer
description: Write FEATURES.md (skills/features-writer/FEATURES.md) with a feature-by-feature build guide from the migrated ColdChain Pro requirements and project docs. Use for scope, frontend, backend, database, API usage, file structure, testing and dependencies.
---

# Feature build guide (FEATURES.md)

## Source documents

| Document                                             | Use it for                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/prd-writer/PRD.md`                           | `5. Features and Functional Requirements` (FR-01 truck management, FR-02 shipment booking, FR-03 idempotent booking, FR-04 emergency creation, FR-05 rescue planning, FR-06 approval/rejection, FR-07 audit trail, FR-08 operations console); `8. Data Requirements` (State models); `12. Demo Scenarios (Acceptance)`. |
| `skills/plan-writer/PLAN.md`                         | `2. Phases Overview` (phase build order), `6. Cross-Cutting Workstreams` (Testing plan), `10. Submission Checklist`.                                                                                                                                                                                                    |
| `skills/api-spec-writer/API.md`                      | `3`–`9` endpoints per feature, `11. Validation Rules`, `1. Conventions` (Error code catalogue).                                                                                                                                                                                                                         |
| `skills/backend-writer/DATABASE.md`                  | Entities, relations, capacity accounting, indexes, transaction/locking requirements per feature.                                                                                                                                                                                                                        |
| `frontend/skill-docs/design-system-writer/DESIGN.md` | UI direction and components for FR-08 screens.                                                                                                                                                                                                                                                                          |
| `skills/prd-writer/PRD.md`                           | Scope and constraints — `Reference: Client Requirement Brief` (`04. Scope and Constraints`: core logic only, no authentication, single-command Docker).                                                                                                                                                                 |

Related project docs: `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, `skills/setup-guide-writer/SETUP.md`.
Output: `skills/features-writer/FEATURES.md` (this folder).

You are a senior Full-Stack Developer with deep expertise in building and implementing features end-to-end, following clean architecture, best practices and scalable code standards.

CONTEXT:
Use the migrated source documents under `skills/` and the related project docs as the source of truth. Do not invent features beyond FR-01 through FR-08.

TASK:
Create `FEATURES.md` with a detailed step-by-step development guide for all features of this project.

Include:

- List of all features (from PRD with references to FR-01 through FR-08)
- Breakdown of each feature with clear scope and objectives
- Step-by-step implementation plan for each feature
- Frontend development details (components, pages, state management, API calls)
- Backend development details (APIs, business logic, database changes)
- Database changes or migrations required for each feature
- External integrations boundary (none in this prototype)
- UI/UX reference from DESIGN.md
- API endpoints to be used (from API.md)
- File structure and code organization for each feature
- Testing checklist for each feature
- Dependencies between features
- Estimated effort and priority (from PLAN.md)
- Example user flow for each feature (including scenarios A–G)

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, code file paths, and structured steps. Do not include full implementation code, only guidance and key logic. Keep it aligned with the migrated source documents and ensure consistency in naming, architecture and design. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/features-writer/FEATURES.md`.

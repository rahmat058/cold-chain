# Skill docs

Every skill lives in its own folder under `.commandcode/skills/<name>/SKILL.md` (documentation-writing + feature skills). Writer skills keep their self-contained output doc under `skills/<name>/` with the numeric prefix removed (`PRD.md`, `DESIGN.md`, `API.md`, ...); the design guardrail `DESIGN.md` + `assets/` live in `frontend/skill-docs/design-system-writer/`. Requirement content is stored inside those docs (primary sections + clearly labeled `Reference:` archival copies), so the skills do not depend on any external requirements folder.

## Requirement content → skill docs

| Requirement content                                                                                                                               | Stored in                                            | Used by skills                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client brief, business idea, problems, scope/constraints, submission requirements + product requirements PRD                                      | `skills/prd-writer/PRD.md`                           | `prd-writer`, `design-system-writer`, `architecture-writer`, `backend-writer`, `api-spec-writer`, `agents-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature`, `frontend-feature` |
| API conventions, health, all endpoint contracts, validation rules, error code catalogue, implementation notes                                     | `skills/api-spec-writer/API.md`                      | `architecture-writer`, `backend-writer`, `api-spec-writer`, `agents-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature`, `frontend-feature`                                       |
| Database entities, relations, capacity accounting, Prisma blueprint, check constraints, capacity query, indexes, transaction/locking requirements | `skills/backend-writer/DATABASE.md`                  | `prd-writer`, `architecture-writer`, `backend-writer`, `api-spec-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature`                                                              |
| Implementation phases 0–7, time budget, testing plan, seed data, observability, AI coding workflow, submission checklist, limitations             | `skills/plan-writer/PLAN.md`                         | `prd-writer`, `design-system-writer`, `architecture-writer`, `backend-writer`, `agents-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature`, `frontend-feature`                    |
| Visual direction, brand, color tokens, typography, spacing, components, states, accessibility + landing page brand/copy content                   | `frontend/skill-docs/design-system-writer/DESIGN.md` | `design-system-writer`, `architecture-writer`, `features-writer`, `frontend-feature`                                                                                                                                                                                                           |
| Brand logos/mark, navigation/status icons, UI mockup screenshots                                                                                  | `frontend/skill-docs/design-system-writer/assets/`   | `design-system-writer`, `frontend-feature`                                                                                                                                                                                                                                                     |

## Skills → output docs

| Skill                  | Source file                                         | Output doc                                           |
| ---------------------- | --------------------------------------------------- | ---------------------------------------------------- |
| `prd-writer`           | `.commandcode/skills/prd-writer/SKILL.md`           | `skills/prd-writer/PRD.md`                           |
| `design-system-writer` | `.commandcode/skills/design-system-writer/SKILL.md` | `frontend/skill-docs/design-system-writer/DESIGN.md` |
| `architecture-writer`  | `.commandcode/skills/architecture-writer/SKILL.md`  | `skills/architecture-writer/ARCHITECTURE.md`         |
| `backend-writer`       | `.commandcode/skills/backend-writer/SKILL.md`       | `skills/backend-writer/DATABASE.md`                  |
| `api-spec-writer`      | `.commandcode/skills/api-spec-writer/SKILL.md`      | `skills/api-spec-writer/API.md`                      |
| `agents-writer`        | `.commandcode/skills/agents-writer/SKILL.md`        | `skills/agents-writer/AGENTS.md`                     |
| `readme-writer`        | `.commandcode/skills/readme-writer/SKILL.md`        | `skills/readme-writer/README.md`                     |
| `plan-writer`          | `.commandcode/skills/plan-writer/SKILL.md`          | `skills/plan-writer/PLAN.md`                         |
| `setup-guide-writer`   | `.commandcode/skills/setup-guide-writer/SKILL.md`   | `skills/setup-guide-writer/SETUP.md`                 |
| `features-writer`      | `.commandcode/skills/features-writer/SKILL.md`      | `skills/features-writer/FEATURES.md`                 |
| `integrations-writer`  | `.commandcode/skills/integrations-writer/SKILL.md`  | `skills/integrations-writer/INTEGRATIONS.md`         |
| `testing-writer`       | `.commandcode/skills/testing-writer/SKILL.md`       | `skills/testing-writer/TESTING.md`                   |
| `debugging-writer`     | `.commandcode/skills/debugging-writer/SKILL.md`     | `skills/debugging-writer/DEBUGGING.md`               |
| `agent-refactor-skill` | `.commandcode/skills/agent-refactor-skill/SKILL.md` | Reference prompt bundle for the doc-writing skills   |
| `frontend-feature`     | `.commandcode/skills/frontend-feature/SKILL.md`     | Frontend feature files, registry updates, tests      |
| `backend-feature`      | `.commandcode/skills/backend-feature/SKILL.md`      | Backend feature module files, Prisma changes, tests  |

## Project guardrails and templates

| Area                | Guardrails                                                                                                                                                                                               | Templates / registries                                                                                                                                                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend            | `frontend/skill-docs/README.md`, `frontend/skill-docs/01..14-*.md`, `frontend/skill-docs/03-design-tokens.md`, `frontend/skill-docs/design-system-writer/DESIGN.md` + assets, `rules/scoped/frontend.md` | `frontend/skill-docs/templates/` (`atom`, `molecule`, `organism`, `page`, `service`, `query-state`, `form`, `test`), `04-components.md`, `06-services.md`, `08-routing.md`, `11-roadmap.md`, `13-review-checklist.md` |
| Backend             | `backend/README.md`, `backend/skill-docs/README.md`, `rules/scoped/backend.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`                                                     | `backend/skill-docs/templates/` (`router`, `controller`, `validation`, `service`, `model`, `types`, `test`, `checklist`)                                                                                              |
| Testing / debugging | `skills/testing-writer/TESTING.md`, `skills/debugging-writer/DEBUGGING.md`, `skills/plan-writer/PLAN.md` — `6. Cross-Cutting Workstreams` (Testing plan), `backend/skill-docs/templates/checklist.md`    | Unit + real PostgreSQL integration tests, command checklists                                                                                                                                                          |

## How any agent uses them

The source of truth for skills is `.commandcode/skills/<name>/SKILL.md` (all skills, including `design-system-writer` and `frontend-feature`); never duplicate `SKILL.md` under `skills/`. `scripts/sync-agent-rules.sh` reads those skill files to regenerate the `AGENTS.md` adapters. Writer output docs live under `skills/<name>/`, and the design output guardrail (`DESIGN.md`) + assets remain in `frontend/skill-docs/design-system-writer/`.

- Command Code: `/prd-writer` or `/skill:prd-writer`
- Any other agent: read the matching `.commandcode/skills/<name>/SKILL.md` directly and follow the prompt
- Other tool adapters can be added later in `scripts/sync-agent-rules.mjs`

Never duplicate `SKILL.md` under `skills/`. Edit the source file under `.commandcode/skills/` (or a rule under `rules/`) and run `scripts/sync-agent-rules.sh`.

## Project subagents

Command Code subagents live directly in `.commandcode/agents/*.md` (loaded each turn, no restart). They align with the skills and rules rather than duplicating them.

| Subagent             | Use for                                                                       | Follows                                                                                |
| -------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `code-reviewer`      | Reviewing a diff or changed files before finishing a task                     | `AGENTS.md`, `rules/`, `frontend/skill-docs/13-review-checklist.md`, backend checklist |
| `frontend-developer` | Building or changing UI, components, pages, services, hooks, forms            | `frontend-feature` skill, `rules/scoped/frontend.md`, `frontend/skill-docs/`           |
| `backend-developer`  | Building or changing API routes, services, models, validation, tests          | `backend-feature` skill, `rules/scoped/backend.md`, `backend/skill-docs/`              |
| `tester`             | Running/adding tests and verification checks, reproducing failures            | `skills/testing-writer/TESTING.md`, `skills/plan-writer/PLAN.md`, folder checks        |
| `debugger`           | Diagnosing failing tests, builds, Docker, Prisma/PostgreSQL or runtime errors | `skills/debugging-writer/DEBUGGING.md`, `rules/`                                       |
| `docs-writer`        | Updating requirement, design and project docs                                 | Writer skills mapped in this file (`PRD.md`, `API.md`, `DATABASE.md`, ...)             |
| `skills-maintainer`  | Auditing/editing/syncing skills, rules and generated adapters                 | This file, `rules/`, `scripts/sync-agent-rules.mjs`                                    |

Inspect or edit them from `/agents`; invoke one by asking for it explicitly (for example, "use the `code-reviewer` subagent to review the diff").

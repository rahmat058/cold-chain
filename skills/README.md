# Skill docs

Every skill lives in its own folder: general skills under `skills/<name>/SKILL.md`, frontend/design guardrail skills under `frontend/docs/skills/<name>/SKILL.md`. Writer skills keep their self-contained reference output doc beside `SKILL.md` with the numeric prefix removed (`PRD.md`, `DESIGN.md`, etc.). Requirement content is stored inside those docs, so the skills do not depend on any external requirements folder.

## Requirement content → skill docs

| Requirement content | Stored in | Used by skills |
| --- | --- | --- |
| Client brief, business idea, problems, scope/constraints, submission requirements + product requirements PRD | `skills/prd-writer/PRD.md` | `prd-writer`, `design-system-writer`, `architecture-writer`, `backend-writer`, `api-spec-writer`, `agents-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `authentication-writer`, `mcp-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature`, `frontend-feature` |
| API conventions, health, all endpoint contracts, validation rules, error code catalogue, implementation notes | `skills/api-spec-writer/API.md` | `architecture-writer`, `backend-writer`, `api-spec-writer`, `agents-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature`, `frontend-feature` |
| Database entities, relations, capacity accounting, Prisma blueprint, check constraints, capacity query, indexes, transaction/locking requirements | `skills/backend-writer/DATABASE.md` | `prd-writer`, `architecture-writer`, `backend-writer`, `api-spec-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature` |
| Implementation phases 0–7, time budget, testing plan, seed data, observability, AI coding workflow, submission checklist, limitations | `skills/plan-writer/PLAN.md` | `prd-writer`, `design-system-writer`, `architecture-writer`, `backend-writer`, `agents-writer`, `readme-writer`, `plan-writer`, `setup-guide-writer`, `features-writer`, `mcp-writer`, `integrations-writer`, `testing-writer`, `debugging-writer`, `backend-feature`, `frontend-feature` |
| Visual direction, brand, color tokens, typography, spacing, components, states, accessibility + landing page brand/copy content | `frontend/docs/skills/design-system-writer/DESIGN.md` | `design-system-writer`, `architecture-writer`, `features-writer`, `frontend-feature` |
| Brand logos/mark, navigation/status icons, UI mockup screenshots | `frontend/docs/skills/design-system-writer/assets/` | `design-system-writer`, `frontend-feature` |

## Skills → output docs

| Skill | Source file | Output doc |
| --- | --- | --- |
| `prd-writer` | `skills/prd-writer/SKILL.md` | `skills/prd-writer/PRD.md` |
| `design-system-writer` | `frontend/docs/skills/design-system-writer/SKILL.md` | `frontend/docs/skills/design-system-writer/DESIGN.md` |
| `architecture-writer` | `skills/architecture-writer/SKILL.md` | `skills/architecture-writer/ARCHITECTURE.md` |
| `backend-writer` | `skills/backend-writer/SKILL.md` | `skills/backend-writer/DATABASE.md` |
| `api-spec-writer` | `skills/api-spec-writer/SKILL.md` | `skills/api-spec-writer/API.md` |
| `agents-writer` | `skills/agents-writer/SKILL.md` | `skills/agents-writer/AGENTS.md` |
| `readme-writer` | `skills/readme-writer/SKILL.md` | `skills/readme-writer/README.md` |
| `plan-writer` | `skills/plan-writer/SKILL.md` | `skills/plan-writer/PLAN.md` |
| `setup-guide-writer` | `skills/setup-guide-writer/SKILL.md` | `skills/setup-guide-writer/SETUP.md` |
| `features-writer` | `skills/features-writer/SKILL.md` | `skills/features-writer/FEATURES.md` |
| `authentication-writer` | `skills/authentication-writer/SKILL.md` | Out of scope for this project; do not generate `AUTHENTICATION.md` |
| `mcp-writer` | `skills/mcp-writer/SKILL.md` | Out of scope for this project; do not generate `MCP.md` |
| `integrations-writer` | `skills/integrations-writer/SKILL.md` | `skills/integrations-writer/INTEGRATIONS.md` |
| `testing-writer` | `skills/testing-writer/SKILL.md` | `skills/testing-writer/TESTING.md` |
| `debugging-writer` | `skills/debugging-writer/SKILL.md` | `skills/debugging-writer/DEBUGGING.md` |
| `agent-refactor-skill` | `skills/agent-refactor-skill/SKILL.md` | Reference prompt bundle for the doc-writing skills |
| `frontend-feature` | `frontend/docs/skills/frontend-feature/SKILL.md` | Frontend feature files, registry updates, tests |
| `backend-feature` | `skills/backend-feature/SKILL.md` | Backend feature module files, Prisma changes, tests |

## Project guardrails and templates

| Area | Guardrails | Templates / registries |
| --- | --- | --- |
| Frontend | `frontend/docs/README.md`, `frontend/docs/01..14-*.md`, `frontend/docs/03-design-tokens.md`, `frontend/docs/skills/design-system-writer/DESIGN.md` + assets, `rules/scoped/frontend.md` | `frontend/docs/templates/` (`atom`, `molecule`, `organism`, `page`, `service`, `query-state`, `form`, `test`), `04-components.md`, `06-services.md`, `08-routing.md`, `11-roadmap.md`, `13-review-checklist.md` |
| Backend | `backend/README.md`, `backend/docs/README.md`, `rules/scoped/backend.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md` | `backend/docs/templates/` (`router`, `controller`, `validation`, `service`, `model`, `types`, `test`, `checklist`) |
| Testing / debugging | `skills/testing-writer/TESTING.md`, `skills/debugging-writer/DEBUGGING.md`, `skills/plan-writer/PLAN.md` §6, `backend/docs/templates/checklist.md` | Unit + real PostgreSQL integration tests, command checklists |

## How any agent uses them

The source of truth stays under `skills/` and `frontend/docs/skills/`. `scripts/sync-agent-rules.sh` copies every skill into the tool-specific skill directory (`.commandcode/skills/`) so Command Code reads the same instructions. The frontend/design guardrail skills (`frontend-feature`, `design-system-writer`) live under `frontend/docs/skills/` with their design doc and assets beside them.

- Command Code: `/prd-writer` or `/skill:prd-writer`
- Any other agent: read the matching `skills/<name>/SKILL.md` or `frontend/docs/skills/<name>/SKILL.md` directly and follow the prompt
- Other tool adapters can be added later in `scripts/sync-agent-rules.mjs`

Never edit the generated copies. Change the source file under `skills/` or `frontend/docs/skills/` and run `scripts/sync-agent-rules.sh`.

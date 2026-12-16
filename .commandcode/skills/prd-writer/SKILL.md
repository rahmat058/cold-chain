---
name: prd-writer
description: Write PRD.md (skills/prd-writer/PRD.md) product requirements for ColdChain Pro. Use when planning product scope, user journeys, roles, data and MVP boundaries.
---

# Product requirements (PRD.md)

## Source documents

| Document | Use it for |
| --- | --- |
| `skills/prd-writer/PRD.md` | Client business idea, competitors, business problems, scope and constraints (§04), submission requirements (§05). |
| `skills/prd-writer/PRD.md` | Product goals, out-of-scope list, roles (§2), domain definitions (§3), FR-01 through FR-08 (§4), non-functional requirements (§5), state models (§6), demo scenarios A–G (§7), success criteria (§8), assumptions and limitations (§9). |

Related project docs: `frontend/docs/skills/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/api-spec-writer/API.md`.
Output: `skills/prd-writer/PRD.md` (this folder).

You are a senior Product Manager and Software Architect experienced in taking products from idea to production.

CONTEXT:
Use the migrated source documents under `skills/` as the requirement source of truth. Do not invent requirements beyond `skills/prd-writer/PRD.md`.

TASK:
Create `PRD.md` that becomes the product source of truth for the coding agent.

Include:
- Problem, value proposition and target users
- Core user journeys and user stories
- Features and functional requirements (reference FR-01 through FR-08)
- Non-functional requirements
- Pages/screens (reference FR-08 and the demo scenarios)
- Roles and permissions (dispatcher, approver, system; no authentication)
- Data requirements (reference `skills/backend-writer/DATABASE.md`)
- Integrations (state the out-of-scope boundaries explicitly)
- Loading, empty and error states
- MVP scope, out-of-scope items and success criteria
- Demo scenarios A–G and assumptions/limitations

RULES:
Do not write code. Do not invent unnecessary features. Avoid over-engineering. Clearly label assumptions and flag decisions requiring my approval. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/prd-writer/PRD.md`.

# Agent setup

Every AI editor must read the same rules. There is one source and generated adapters.

## The rule

| Layer | Location |
|---|---|
| Source guards | `rules/always/*.md` (repo root) |
| Scoped guards | `rules/scoped/frontend.md`, `rules/scoped/backend.md` |
| Source skills | `skills/<name>/SKILL.md` and `frontend/docs/skills/<name>/SKILL.md` |
| Writer output docs | beside each writer `SKILL.md` (`PRD.md`, `DESIGN.md`, `API.md`, `DATABASE.md`, `PLAN.md`, ...) |
| Frontend docs | `frontend/docs/01..14-*.md`, `frontend/docs/templates/`, `frontend/docs/skills/` |
| Backend docs/templates | `backend/README.md`, `backend/docs/README.md`, `backend/docs/templates/` |
| Generated adapters | do not edit by hand |
| Regenerate | `scripts/sync-agent-rules.sh` from the repo root |

Generated adapters are copies, not symlinks, so they behave the same on Windows, macOS and Linux.

## Tool matrix

| Tool | File it reads | Delivery |
|---|---|---|
| Command Code | `AGENTS.md`, nested `AGENTS.md`, `.commandcode/skills/` | generated copies |
| Other tools | `AGENTS.md` | generated copy |

Additional tool-specific adapters (Claude Code, Qoder, Cursor, Copilot, etc.) are not generated currently. Add them to `scripts/sync-agent-rules.mjs` later when needed.

`scripts/sync-agent-rules.mjs` (called by `scripts/sync-agent-rules.sh`) rewrites `AGENTS.md`, the nested `frontend/AGENTS.md` and `backend/AGENTS.md`, and copies each skill into `.commandcode/skills/`.

## Regenerate

From the repo root:

```bash
scripts/sync-agent-rules.sh
```

## Check for drift

```bash
scripts/sync-agent-rules.sh --check
```

Read only. Exits 1 when any adapter is out of date. Run it before a push if you changed a rule or skill.

## Adding a new tool

1. Add a builder for the tool's rule file in `scripts/sync-agent-rules.mjs`.
2. Add its adapter paths (and skill folder if it supports skills) to the expected map.
3. Run the script.
4. Add a row to the matrix above.

## Boundaries

| Never | Why |
|---|---|
| edit a generated adapter | it is overwritten |
| add a rule in two places | drift starts on day one |
| edit `rules/always/*.md` expecting one tool only | every tool reads the same source |
| edit a `skills/<name>/SKILL.md` or `frontend/docs/skills/<name>/SKILL.md` (or its output doc) expecting one tool only | change the source and run the script |

## Skill loading

| Tool | How the skill is found |
|---|---|
| Command Code | `.commandcode/skills/<skill-name>/SKILL.md` |
| Other tools | `AGENTS.md` points to `skills/` and `frontend/docs/skills/` |

The frontend feature skill (`frontend/docs/skills/frontend-feature/SKILL.md`) is the executable workflow; its docs checklist is `docs/12-contributing.md` and its visual guardrail is `docs/skills/design-system-writer/DESIGN.md` + `docs/03-design-tokens.md`. The backend feature skill (`skills/backend-feature/SKILL.md`) points to `rules/scoped/backend.md`, `backend/docs/README.md` and `backend/docs/templates/`.

Assignment requirement content is embedded inside the skill output docs (`skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `frontend/docs/skills/design-system-writer/DESIGN.md`) so agents do not depend on any external requirements folder.

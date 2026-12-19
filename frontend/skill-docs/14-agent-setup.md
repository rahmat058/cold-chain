# Agent setup

Every AI editor must read the same rules. There is one source and generated adapters.

## The rule

| Layer                  | Location                                                                                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source guards          | `rules/always/*.md` (repo root)                                                                                                                                                         |
| Scoped guards          | `rules/scoped/frontend.md`, `rules/scoped/backend.md`                                                                                                                                   |
| Source skills          | `.commandcode/skills/<name>/SKILL.md`                                                                                                                                                   |
| Writer output docs     | under `skills/<name>/` (`PRD.md`, `API.md`, `DATABASE.md`, `PLAN.md`, ...); design-system-writer output `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`       |
| Frontend docs          | `frontend/skill-docs/01..14-*.md`, `frontend/skill-docs/templates/`, `frontend/skill-docs/design-system-writer/`                                                                        |
| Backend docs/templates | `backend/README.md`, `backend/skill-docs/README.md`, `backend/skill-docs/templates/`                                                                                                    |
| Generated adapters     | do not edit by hand                                                                                                                                                                     |
| Regenerate             | `scripts/sync-agent-rules.sh` from the repo root                                                                                                                                        |

Generated adapters are copies, not symlinks, so they behave the same on Windows, macOS and Linux.

## Tool matrix

| Tool         | File it reads                                           | Delivery                        |
| ------------ | ------------------------------------------------------- | ------------------------------- |
| Command Code | `AGENTS.md`, nested `AGENTS.md`, `.commandcode/skills/` | generated adapters + skill sources |
| Other tools  | `AGENTS.md`                                             | generated copy                  |

Additional tool-specific adapters (Claude Code, Qoder, Cursor, Copilot, etc.) are not generated currently. Add them to `scripts/sync-agent-rules.mjs` later when needed.

`scripts/sync-agent-rules.mjs` (called by `scripts/sync-agent-rules.sh`) rewrites `AGENTS.md`, the nested `frontend/AGENTS.md` and `backend/AGENTS.md` from the rules and `.commandcode/skills/<name>/SKILL.md` sources, rejects duplicate `skills/<name>/SKILL.md` files, and verifies the required writer output docs and design assets exist.

## Regenerate

From the repo root:

```bash
scripts/sync-agent-rules.sh
```

## Check for drift

```bash
scripts/sync-agent-rules.sh --check
```

Read only. Exits 1 when any adapter is out of date, a duplicate `SKILL.md` exists under `skills/`, or a required writer output doc/design asset is missing. Run it before a push if you changed a rule or skill.

## Adding a new tool

1. Add a builder for the tool's rule file in `scripts/sync-agent-rules.mjs`.
2. Add its adapter paths (and skill folder if it supports skills) to the expected map.
3. Run the script.
4. Add a row to the matrix above.

## Boundaries

| Never                                                                                                                                                   | Why                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| edit a generated adapter                                                                                                                                | it is overwritten                    |
| add a rule in two places                                                                                                                                | drift starts on day one              |
| edit `rules/always/*.md` expecting one tool only                                                                                                        | every tool reads the same source     |
| edit a `.commandcode/skills/<name>/SKILL.md` or rule expecting one tool only                                                                          | change the source and run the script |

## Skill loading

| Tool         | How the skill is found                                     |
| ------------ | ---------------------------------------------------------- |
| Command Code | `.commandcode/skills/<skill-name>/SKILL.md`                |
| Other tools  | `AGENTS.md` points to `.commandcode/skills/` and `frontend/skill-docs/` |

The frontend feature skill (`.commandcode/skills/frontend-feature/SKILL.md`) is the executable workflow; its docs checklist is `frontend/skill-docs/12-contributing.md` and its visual guardrail is `frontend/skill-docs/design-system-writer/DESIGN.md` + `frontend/skill-docs/03-design-tokens.md`. The backend feature skill (`.commandcode/skills/backend-feature/SKILL.md`) points to `rules/scoped/backend.md`, `backend/skill-docs/README.md` and `backend/skill-docs/templates/`.

Assignment requirement content is embedded inside the skill output docs (`skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`) so agents do not depend on any external requirements folder.

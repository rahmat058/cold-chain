# Agent setup

Every AI editor must read the same rules. There is one source and generated adapters.

## The rule

| Layer                  | Location                                                                                                                                                                         |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source guards          | `rules/always/*.md` (repo root)                                                                                                                                                  |
| Scoped guards          | `rules/scoped/frontend.md`, `rules/scoped/backend.md`                                                                                                                            |
| Source skills          | `.commandcode/skills/<name>/SKILL.md`                                                                                                                                            |
| Source subagents       | `.commandcode/agents/*.md`                                                                                                                                                       |
| Writer output docs     | under `skills/<name>/` (`PRD.md`, `API.md`, `DATABASE.md`, `PLAN.md`, ...); design-system-writer output `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/` |
| Frontend docs          | `frontend/skill-docs/01..14-*.md`, `frontend/skill-docs/templates/`, `frontend/skill-docs/design-system-writer/`                                                                 |
| Backend docs/templates | `backend/README.md`, `backend/skill-docs/README.md`, `backend/skill-docs/templates/`                                                                                             |
| Generated adapters     | do not edit by hand                                                                                                                                                              |
| Regenerate             | `scripts/sync-agent-rules.sh` from the repo root                                                                                                                                 |

Generated adapters are copies, not symlinks, so they behave the same on Windows, macOS and Linux.

## Tool matrix

| Tool         | Rules / instructions                                                                                         | Skills                                                   | Subagents                        |
| ------------ | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | -------------------------------- |
| Command Code | `AGENTS.md`, nested `AGENTS.md`                                                                              | `.commandcode/skills/<name>/SKILL.md`                    | `.commandcode/agents/*.md`       |
| Claude Code  | `CLAUDE.md`, `frontend/CLAUDE.md`, `backend/CLAUDE.md`                                                       | `.claude/skills/<name>/SKILL.md`                         | `.claude/agents/<name>.md`       |
| Cursor       | `AGENTS.md`, nested `AGENTS.md`; `.cursor/rules/*.mdc`                                                       | `.cursor/skills/<name>/SKILL.md`                         | `.cursor/agents/<name>.md`       |
| OpenAI Codex | `AGENTS.md`, nested `AGENTS.md`; `.codex/config.toml`                                                        | `.agents/skills/<name>/SKILL.md`                         | `.codex/agents/<name>.toml`      |
| Windsurf     | `AGENTS.md`; `.windsurf/rules/*.md`                                                                          | `.windsurf/skills/<name>/SKILL.md`                       | `.windsurf/workflows/<name>.md`  |
| Gemini CLI   | `GEMINI.md`, `frontend/GEMINI.md`, `backend/GEMINI.md`                                                       | `.gemini/skills/<name>/SKILL.md` (and `.agents/skills/`) | `.gemini/agents/<name>.md`       |
| Copilot      | `.github/copilot-instructions.md`; `.github/instructions/*.instructions.md`; `AGENTS.md`, nested `AGENTS.md` | `.github/skills/<name>/SKILL.md`                         | `.github/agents/<name>.agent.md` |

`AGENTS.md` (root + nested) and `.agents/skills/` are the cross-agent standard copies read by Codex, Cursor, Windsurf, GitHub Copilot and other AGENTS.md-compatible tools.

`scripts/sync-agent-rules.mjs` (called by `scripts/sync-agent-rules.sh`) rewrites `AGENTS.md` and every row in the matrix from `rules/`, `.commandcode/skills/<name>/SKILL.md` and `.commandcode/agents/*.md`, rejects duplicate `skills/<name>/SKILL.md` files, verifies the required writer output docs and design assets exist, and sets the Codex instruction budget in `.codex/config.toml` (`project_doc_max_bytes = 131072`) so root plus nested AGENTS files are not truncated.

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

1. Add builders for the tool's rule/instruction, skill and/or subagent files in `scripts/sync-agent-rules.mjs`.
2. Add its adapter paths to the `expected` map and a row to the matrix above.
3. Run the script.
4. Add a row to the matrix above.

## Boundaries

| Never                                                                                                                  | Why                                  |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| edit a generated adapter                                                                                               | it is overwritten                    |
| add a rule in two places                                                                                               | drift starts on day one              |
| edit `rules/always/*.md` expecting one tool only                                                                       | every tool reads the same source     |
| edit a `.commandcode/skills/<name>/SKILL.md` or rule expecting one tool only                                           | change the source and run the script |
| edit `.commandcode/agents/*.md` expecting one tool only                                                                | change the source and run the script |
| hand-edit `CLAUDE.md`, `GEMINI.md`, `.claude/`, `.cursor/`, `.codex/`, `.gemini/`, `.windsurf/` or `.github/` adapters | they are overwritten                 |

## Skill loading

| Tool         | How the skill is found                                                  |
| ------------ | ----------------------------------------------------------------------- |
| Command Code | `.commandcode/skills/<skill-name>/SKILL.md`                             |
| Claude Code  | `.claude/skills/<skill-name>/SKILL.md`                                  |
| Cursor       | `.cursor/skills/<skill-name>/SKILL.md`                                  |
| OpenAI Codex | `.agents/skills/<skill-name>/SKILL.md`                                  |
| Windsurf     | `.windsurf/skills/<skill-name>/SKILL.md`                                |
| Gemini CLI   | `.gemini/skills/<skill-name>/SKILL.md` (and `.agents/skills/`)          |
| Copilot      | `.github/skills/<skill-name>/SKILL.md`                                  |
| Other tools  | `AGENTS.md` points to `.commandcode/skills/` and `frontend/skill-docs/` |

The frontend feature skill (`.commandcode/skills/frontend-feature/SKILL.md`) is the executable workflow; its docs checklist is `frontend/skill-docs/12-contributing.md` and its visual guardrail is `frontend/skill-docs/design-system-writer/DESIGN.md` + `frontend/skill-docs/03-design-tokens.md`. The backend feature skill (`.commandcode/skills/backend-feature/SKILL.md`) points to `rules/scoped/backend.md`, `backend/skill-docs/README.md` and `backend/skill-docs/templates/`.

Assignment requirement content is embedded inside the skill output docs (`skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`) so agents do not depend on any external requirements folder.

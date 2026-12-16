# Agent setup

Every AI editor must read the same rules. There is one source and generated adapters.

## The rule

| Layer | Location |
|---|---|
| Source guards | `rules/always/*.md` (repo root) |
| Scoped guards | `rules/scoped/frontend.md`, `rules/scoped/backend.md` |
| Source skills | `skills/<name>/SKILL.md` and `frontend/docs/skills/<name>/SKILL.md` (writer skills keep their output doc beside `SKILL.md`) |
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

```
scripts/sync-agent-rules.sh
```

## Check for drift

```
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

The frontend feature skill is a pointer. The step list it enforces is `docs/12-contributing.md`. The backend feature skill points to `rules/scoped/backend.md` and `backend/README.md`.

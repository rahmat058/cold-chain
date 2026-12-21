# Shared code quality rules

## TypeScript

- Strict mode is mandatory on frontend and backend.
- No `any` in app code, props, service return types or tests. Use `unknown` plus narrowing at boundaries.
- Keep API request and response types aligned between frontend services and backend contracts.

## Validation and errors

- Validate every external input with Zod at the HTTP boundary. Reject unknown fields where practical.
- Use the standard success envelope `{ data, meta? }` and error envelope `{ error: { code, message, details } }`.
- Use the documented error codes and HTTP statuses from `skills/api-spec-writer/API.md`; do not invent new client-facing codes except the explicit scaffold-only `NOT_IMPLEMENTED` until a route is implemented.
- One error middleware handles all errors. Never return raw database errors, SQL or stack traces.
- Never trust client-supplied capacity, totals, scores, eligibility or allocations. Recompute critical values server-side.

## Structure and style

- Follow the folder and naming conventions of the area you are editing. Do not rename established patterns.
- Start new frontend/backend file sets from the matching template in `frontend/skill-docs/templates/` or `backend/skill-docs/templates/`, then update the relevant registry.
- Keep controllers/components/screens thin. Business invariants live in services and the database.
- Avoid over-engineering: no abstraction for a single use, no speculative feature flags, no unused code or backward-compatibility shims.
- Add comments only where the logic is not self-evident. Do not add comments to code you did not change.
- Reuse existing components, tokens, services and shared helpers before creating new ones.

## Agent adapters

- Sources: `rules/` for rules, `.commandcode/skills/<name>/SKILL.md` for skills and `.commandcode/agents/*.md` for project subagents.
- Generated adapters (never edit by hand): `AGENTS.md`, `frontend/AGENTS.md`, `backend/AGENTS.md`; `CLAUDE.md` + `.claude/skills/` + `.claude/agents/`; `GEMINI.md` + `.gemini/skills/` + `.gemini/agents/`; `.agents/skills/`; `.cursor/rules/` + `.cursor/skills/` + `.cursor/agents/`; `.codex/config.toml` + `.codex/agents/`; `.windsurf/rules/` + `.windsurf/skills/` + `.windsurf/workflows/`; `.github/copilot-instructions.md` + `.github/instructions/` + `.github/skills/` + `.github/agents/`.
- Never edit generated adapters by hand. Edit the source in `rules/`, `.commandcode/skills/<name>/SKILL.md` or `.commandcode/agents/*.md` (and each writer skill's output doc under `skills/<name>/`; design `DESIGN.md` + assets live in `frontend/skill-docs/design-system-writer/`), then run `scripts/sync-agent-rules.sh` and verify with `scripts/sync-agent-rules.sh --check`. Never duplicate `SKILL.md` under `skills/`.
- Project subagents live as sources in `.commandcode/agents/*.md`: `code-reviewer`, `frontend-developer`, `backend-developer`, `tester`, `debugger`, `docs-writer` and `skills-maintainer`. They align with `rules/` and `.commandcode/skills/` and load on the next turn; delegate to the matching subagent when a task fits its description. See `rules/always/30-subagents.md` for their scopes, tools and handoff rules. The sync script mirrors them into `.claude/agents/`, `.cursor/agents/`, `.codex/agents/`, `.gemini/agents/`, `.github/agents/` and `.windsurf/workflows/`.

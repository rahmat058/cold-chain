# ColdChain Pro — Agent System Design (skills/agents-writer/AGENTS.md)

> Source of truth for AI coding agent rules, skills, workflows and collaboration in this repository.
> Derived from `skills/prd-writer/PRD.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, `rules/`, `.commandcode/skills/`, `.commandcode/agents/`, and `scripts/sync-agent-rules.mjs`.

## 1. Scope: Runtime Agents vs Coding Agents

ColdChain Pro has **no runtime autonomous AI agents, no autonomous dispatch agents, no paid LLM API calls and no MCP servers**. Rescue planning is a deterministic local heuristic engine (`heuristic-v1`) with an offline rule-based AI-assisted triage summary boundary (`local-heuristic` / `local-triage-v1`) that is advisory only and cannot override deterministic eligibility/capacity/scoring/completeness. Redis Stack is used only as a non-authoritative read-response cache with TTL + version invalidation and a RedisInsight dashboard. Local MailHog best-effort booking-confirmation email is the only notification side effect; external notification providers remain out of scope. The assignment requires disclosing the AI coding agent(s) used to build the solution and preserving original agent logs in `git-log.md`.

This document defines the **coding-agent system** that helps humans build and maintain the repository. The canonical sources are `rules/`, `.commandcode/skills/` and `.commandcode/agents/`; the sync script generates adapters for Command Code (`AGENTS.md`), Claude Code, Cursor, OpenAI Codex, Windsurf, Gemini CLI and GitHub Copilot, plus the cross-agent `AGENTS.md` and `.agents/skills/` copies.

## 2. Agents and Roles

| Agent / actor                | Purpose                                                                                | Scope                                              |
| ---------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Human owner                  | Sets task, approves plans/assumptions, approves risky actions and commits              | All decisions; final authority                     |
| Coding agent (any tool)      | Reads source of truth, edits code/docs in scope, runs verification, reports truthfully | Repository files only; follows `rules/` and skills |
| Review agent / reviewer pass | Checks invariants, structure, tests, accessibility and docs consistency                | Read-only analysis + required fixes                |
| System (runtime actor label) | Writes audit events for server-side actions                                            | API runtime, not an LLM                            |

No agent may act as an authenticated user; the prototype has no authentication. No agent may make decisions about high-value cargo autonomous, because no autonomous rescue action exists: plans require explicit dispatcher approval.

## 3. Source Files and Generated Adapters

### Single source of truth

| Path                                                                | Content                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rules/always/00-workflow.md`                                       | Start-here reading, scope boundaries, verification and safety                                                                                                                                                                                                                             |
| `rules/always/10-code-quality.md`                                   | TypeScript strictness, validation/errors, structure/style, adapter rules                                                                                                                                                                                                                  |
| `rules/always/20-security-and-data.md`                              | Secrets, transactions/locks, capacity, idempotency, audit, no auth                                                                                                                                                                                                                        |
| `rules/scoped/frontend.md`                                          | Frontend layers, naming, tokens, accessibility, screens, guardrails                                                                                                                                                                                                                       |
| `rules/scoped/backend.md`                                           | Backend feature pattern, invariants, testing and commands                                                                                                                                                                                                                                 |
| `.commandcode/skills/<name>/SKILL.md`                               | All skills (documentation-writing + feature); writer skills keep their output doc (`PRD.md`, `DESIGN.md`, ...) under `skills/<name>/`; never duplicate `SKILL.md` under `skills/`. The design-system-writer's `DESIGN.md` + assets live under `frontend/skill-docs/design-system-writer/` |
| `.commandcode/agents/<name>.md`                                     | Project subagent sources (Command Code custom agents), mirrored by the sync script into the other tool folders and Windsurf workflows                                                                                                                                                     |
| `frontend/skill-docs/01..14-*.md`, `frontend/skill-docs/templates/` | Frontend conventions, registries, guardrails and copy-paste templates                                                                                                                                                                                                                     |
| `backend/skill-docs/README.md`, `backend/skill-docs/templates/`     | Backend feature templates and done checklist                                                                                                                                                                                                                                              |

### Generated adapters (never edit by hand)

`scripts/sync-agent-rules.sh` (backed by `scripts/sync-agent-rules.mjs`) generates:

- Rules / instructions: `AGENTS.md`, `frontend/AGENTS.md`, `backend/AGENTS.md` (cross-agent); `CLAUDE.md` + `frontend/CLAUDE.md` + `backend/CLAUDE.md` (Claude Code); `GEMINI.md` + `frontend/GEMINI.md` + `backend/GEMINI.md` (Gemini CLI); `.cursor/rules/*.mdc` (Cursor); `.windsurf/rules/*.md` (Windsurf); `.github/copilot-instructions.md` + `.github/instructions/*.instructions.md` (GitHub Copilot); `.codex/config.toml` (Codex instruction budget).
- Skills: canonical `.commandcode/skills/<name>/SKILL.md`; mirrored to `.agents/skills/` (cross-agent/Codex/Gemini), `.claude/skills/`, `.cursor/skills/`, `.gemini/skills/`, `.windsurf/skills/` and `.github/skills/`. Never duplicate `SKILL.md` under `skills/`.
- Subagents: canonical `.commandcode/agents/*.md`; mirrored to `.claude/agents/<name>.md`, `.cursor/agents/<name>.md`, `.codex/agents/<name>.toml`, `.gemini/agents/<name>.md`, `.github/agents/<name>.agent.md` and `.windsurf/workflows/<name>.md`.

Workflow: edit `rules/`, `.commandcode/skills/<name>/SKILL.md` or `.commandcode/agents/*.md` (and each writer skill's output doc under `skills/<name>/`; design `DESIGN.md` + assets live under `frontend/skill-docs/design-system-writer/`) only, then run `scripts/sync-agent-rules.sh` and verify with `scripts/sync-agent-rules.sh --check`. Do not hand-edit generated adapters.

## 4. Available Skills, Triggers and Inputs/Outputs

| Skill                  | Trigger                                                | Inputs                                                                                                                                                                                                                                       | Output                                               |
| ---------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `prd-writer`           | Creating product requirements                          | `skills/prd-writer/PRD.md`                                                                                                                                                                                                                   | `skills/prd-writer/PRD.md`                           |
| `design-system-writer` | Defining visual/UX system                              | `frontend/skill-docs/design-system-writer/DESIGN.md`, `frontend/skill-docs/design-system-writer/assets/`, `skills/prd-writer/PRD.md`                                                                                                         | `frontend/skill-docs/design-system-writer/DESIGN.md` |
| `architecture-writer`  | Defining system architecture                           | `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `skills/api-spec-writer/API.md`                                                         | `skills/architecture-writer/ARCHITECTURE.md`         |
| `backend-writer`       | Designing database/backend guide                       | `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, `skills/prd-writer/PRD.md`                                                                                                               | `skills/backend-writer/DATABASE.md`                  |
| `api-spec-writer`      | Writing API specification                              | `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/prd-writer/PRD.md`                                                                                                                                             | `skills/api-spec-writer/API.md`                      |
| `agents-writer`        | Designing agent system docs                            | `skills/prd-writer/PRD.md`, `skills/plan-writer/PLAN.md`, `skills/api-spec-writer/API.md`, `rules/`, `.commandcode/skills/`                                                                                                                  | `skills/agents-writer/AGENTS.md`                     |
| `readme-writer`        | Writing README                                         | all docs under `skills/` + repo facts                                                                                                                                                                                                        | `skills/readme-writer/README.md`                     |
| `plan-writer`          | Writing implementation plan                            | `skills/plan-writer/PLAN.md`, `skills/prd-writer/PRD.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/architecture-writer/ARCHITECTURE.md`                                                                                 | `skills/plan-writer/PLAN.md`                         |
| `setup-guide-writer`   | Writing setup guide                                    | `skills/plan-writer/PLAN.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, repo setup files                                                                                                                         | `skills/setup-guide-writer/SETUP.md`                 |
| `features-writer`      | Writing feature build guide                            | `skills/prd-writer/PRD.md` FR-01..FR-08, `skills/plan-writer/PLAN.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`                                            | `skills/features-writer/FEATURES.md`                 |
| `integrations-writer`  | External integrations guide                            | `skills/prd-writer/PRD.md`, `skills/plan-writer/PLAN.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`                                                                                                               | `skills/integrations-writer/INTEGRATIONS.md`         |
| `testing-writer`       | Testing and QA guide                                   | `skills/plan-writer/PLAN.md` — `6. Cross-Cutting Workstreams` (Testing plan), `skills/prd-writer/PRD.md` — `5. Features and Functional Requirements` (FR-01..FR-08), `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`    | `skills/testing-writer/TESTING.md`                   |
| `debugging-writer`     | Debugging playbook                                     | `skills/plan-writer/PLAN.md` — `6. Cross-Cutting Workstreams` (Error handling and observability), `skills/api-spec-writer/API.md` — `1. Conventions` (Error code catalogue), `skills/prd-writer/PRD.md`, `skills/backend-writer/DATABASE.md` | `skills/debugging-writer/DEBUGGING.md`               |
| `agent-refactor-skill` | Refactoring writer skills/prompts                      | `.commandcode/skills/`                                                                                                                                                                                                                       | Reference prompt bundle                              |
| `frontend-feature`     | Any UI/service/mock/hook/page change under `frontend/` | Frontend docs + design guardrails + task                                                                                                                                                                                                     | Feature files, registry updates, tests               |
| `backend-feature`      | Any backend feature change under `backend/`            | Backend rules + migrated project docs under `skills/` + task                                                                                                                                                                                 | Feature module files, Prisma changes, tests          |

Skill triggers: the user explicitly invokes a skill (`/<skill-name>`), or the task clearly matches a skill description. Skill sources live in `.commandcode/skills/<name>/SKILL.md` and are never duplicated under `skills/`.

## 5. When Agents Run (Workflow Triggers)

The human directs the agent; there is no autonomous scheduler. Agent runs start when the human asks for a task and end when verification passes or a blocker is reported. Recommended increment sequence for this project (from `skills/plan-writer/PLAN.md`):

1. Read the migrated requirement docs under `skills/` + `AGENTS.md`; summarize assumptions and conflicts before coding.
2. Create repository structure and project setup only.
3. Implement Prisma schema, migrations and seed data.
4. Implement truck/temperature domain helpers with tests.
5. Implement the booking transaction, locking, idempotency and PostgreSQL integration tests.
6. Implement emergency creation and the local rescue planner with tests.
7. Implement the approval transaction and concurrency tests.
8. Implement frontend screens and API integration.
9. Implement Docker Compose and verify clean startup.
10. Review the repository against acceptance criteria; fix issues without weakening invariants.

Do not jump ahead of unfinished invariants. Documentation-first, then tests, then implementation.

## 6. Agent Prompt Template (System Prompt)

Use this as the baseline instruction to any coding agent:

```text
You are working in the ColdChain Pro repository. Read AGENTS.md and the relevant
rules/skills before changing anything. Read existing files before editing them.
Source of truth: the project docs (skills/prd-writer/PRD.md through
skills/debugging-writer/DEBUGGING.md). Do not invent requirements, endpoints, fields, states or screens.
Scope: core logic only. No authentication, signup, login, JWT, RBAC, payments,
external notification providers, Kafka/message queues, microservices or paid AI APIs.
Redis Stack is used only for non-authoritative read-response caching with TTL + version
invalidation and a RedisInsight dashboard. The local MailHog booking-confirmation email
is the only notification side effect: best-effort after a newly committed CONFIRMED
booking, never retried, never resent on idempotent replay, never fails the booking.
Rescue planning is a deterministic local
heuristic assisted by an offline rule-based triage summary, never a trained model
or external LLM. All repository content stays in English.

Preserve invariants: capacity derived from active allocation rows (plus active
rescue reservations), never a mutable availableCapacity field; POST /api/v1/bookings
and POST /api/v1/disruptions require Idempotency-Key with durable scoped DB
idempotency ((scope, key) unique + canonical hash); transactions lock truck IDs in
sorted order and recompute capacity inside the transaction; rescue planner
filters before scoring and incomplete plans cannot be approved; local triage
assistant remains advisory; duplicate dispatch on retry is forbidden; booking
confirmation email is best-effort only after a newly created CONFIRMED booking
commits (never retried, never resent on replay, never fails the booking); audit
events are append-only without secrets; never expose stack traces, SQL, secrets
or raw database errors.

Validate with Zod at the HTTP boundary, use the standard { data, meta? } and
{ error: { code, message, details } } envelopes, and use documented error codes.
Do not claim a feature works unless you actually ran and verified it. Do not use
in-memory state for idempotency/capacity; do not use SQLite or mocks for
PostgreSQL concurrency tests; do not fake UI success states.

Before finishing, run: backend `pnpm typecheck`, `pnpm test`, `pnpm build`;
frontend `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`;
adapter sync check if rules/skills changed. Flag assumptions instead of silently
choosing new behaviour. Do not create git commits unless the human asks. Preserve
raw agent logs in git-log.md; never rewrite them to look cleaner.
```

## 7. Agent Tools and MCP Servers

- **Tools:** standard repository read/edit/search/terminal tools provided by the host coding agent. Agents may run project commands (`pnpm`, Prisma, Docker Compose) only with normal workspace permissions.
- **MCP servers:** none configured or required. Database access is through Prisma and the backend process, not through an MCP database tool. Do not add MCP servers for this prototype.
- **Paid/external AI services:** not used by the application and not required by agents.

## 8. Collaboration and Handoff

Agents collaborate through repository files, not shared memory:

1. Human gives task + relevant source docs.
2. Implementer reads rules/docs, states assumptions, edits scoped files.
3. Implementer runs checks and updates docs/registries in the same change when behaviour or structure changes.
4. Reviewer/next agent reads the diff, runs checks, reviews invariants/checklist.
5. Handoff notes state: what changed, commands run and results, unresolved assumptions/blockers.
6. Human approves risky actions, commits and submissions.

Generated adapters are regenerated after rule/skill edits so every tool receives the same instructions. Never rely on conversation-only context; keep durable decisions in repo docs.

## 9. Memory and Context Management

- **Durable memory:** repository docs (`skills/prd-writer/PRD.md`..`skills/debugging-writer/DEBUGGING.md`), rules, frontend docs, `git-log.md`.
- **Task memory:** the human's current prompt and the active plan/task list; no hidden cross-session state.
- **Agent log:** append raw prompts/commands/outputs to `git-log.md` as required by the assignment; never rewrite or summarize it to look cleaner.
- **Context rule:** if a fact is needed across agents, write it in the appropriate doc/rule; do not rely on prior chat memory.

## 10. Guardrails and Safety Rules

- No authentication/RBAC implementation; out of scope.
- No secrets/credentials/.env committed; `.env.example` holds placeholders only.
- No destructive git/filesystem actions without explicit approval; no commits unless asked.
- No invented requirements/endpoints/fields/states/screens; flag assumptions.
- No paid AI APIs, Kafka/message queues, microservices, external notification providers or payments. Redis Stack is allowed only for read-response caching with invalidation (RedisInsight dashboard); local MailHog booking-confirmation and rescue-dispatch emails must remain best-effort with no retries and no replay/retry resend; never cache authoritative capacity/idempotency/rescue state.
- Never trust client-supplied capacity, totals, scores, eligibility or allocations.
- Keep controllers/components thin; business invariants in services and PostgreSQL.
- Preserve the migrated requirement docs and original `git-log.md` content.
- Keep all repository content in English.

## 11. Error Handling, Retries and Recovery

- Backend: one error middleware maps known `AppError` codes; unknown errors become `500 INTERNAL_ERROR`; never leak internals.
- Database concurrency: bounded retries only for safe transient conflicts; never retry the best-effort local MailHog booking-confirmation or rescue-dispatch emails or any future external side effect; this prototype has no real external dispatch provider.
- Idempotent booking: replay stored result for same key/hash; `409` on key reuse with different payload; concurrent same-key never duplicates.
- Planner/approval: conflicts return documented `409` codes and leave no partial allocation changes.
- Agents: if a command fails, read logs, isolate cause, fix root cause; do not bypass checks (`--no-verify`) or weaken tests. If unable to proceed, report the blocker and evidence.

## 12. Logging and Observability

- **Application:** structured Winston logs with configurable `LOG_LEVEL`; request method/URL/status/duration; no secrets or full sensitive payloads.
- **Business audit:** append-only `AuditLog` rows for truck changes, booking create/cancel, allocation changes, emergency changes, rescue plan generate/approve/reject/dispatch and idempotency conflicts.
- **Agent observability:** `git-log.md` captures original agent logs; `scripts/sync-agent-rules.sh --check` verifies generated adapter consistency; verification commands provide evidence in handoff notes.
- **Health:** `GET /health` and `GET /health/ready` (DB check + `redis: up|down`; Redis down degrades to cache bypass).
- **Cache observability:** `/api/v1` GET responses expose `X-Cache: HIT|MISS|BYPASS`; successful mutations increment `coldchain:cache:version`; RedisInsight at `http://localhost:8001` shows keys/TTLs.
- **Mail observability:** backend logs a warning if best-effort MailHog delivery fails (`Mail delivery failed`); MailHog UI/API at `http://localhost:8025` / `GET /api/v2/messages` shows captured booking-confirmation and rescue-dispatch emails; idempotent replays, rejected/incomplete/failed/duplicate approvals intentionally produce no new message.

## 13. Human-in-the-Loop Points

Human approval is required for:

- Approving/rejecting rescue plans in the product (dispatcher action; system never auto-dispatches).
- Destructive operations (deleting files, resetting databases/volumes, force pushes, resetting branches).
- Git commits, pushes, repository visibility changes and submission.
- Resolving flagged assumptions (e.g., `TEMPERATURE_BREACH` truck status policy, missing location/route policy, one active booking per shipment).
- Adding or changing dependencies, infrastructure or scope; documenting new assumptions.

## 14. Scalability of the Agent System

- Single source in `rules/`, `.commandcode/skills/` and `.commandcode/agents/`; generated adapters keep Command Code, Claude Code, Cursor, OpenAI Codex, Windsurf, Gemini CLI, GitHub Copilot and AGENTS.md-compatible tools aligned without duplicate edits.
- Adding a new coding agent: add a generated adapter target to `scripts/sync-agent-rules.mjs` if needed, run sync, verify `--check`.
- Adding a new skill: create `.commandcode/skills/<name>/SKILL.md` (and its output doc under `skills/<name>/` if it is a writer skill), sync adapters, update docs/README references.
- Adding a new subagent: create `.commandcode/agents/<name>.md` with `name`, `description` and `tools`, sync adapters, update `skills/README.md` and `rules/always/30-subagents.md`.
- Adding a new feature skill/feature: follow the phase order and feature module file pattern; update registries and docs in the same change.

## 15. Example Agent Workflows

### Workflow A — Implement booking engine (backend)

1. Read `skills/prd-writer/PRD.md` FR-02/FR-03, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`, `skills/plan-writer/PLAN.md`, `rules/scoped/backend.md`, `.commandcode/skills/backend-feature/SKILL.md`.
2. Verify existing `bookings` feature files and Prisma schema before editing.
3. Implement Zod validation, canonical hashing, service transaction with sorted locks, deterministic split allocation, durable idempotency, audit writes, error mapping.
4. Add unit tests + PostgreSQL integration tests for split, rollback, replay, key misuse, concurrent last slot.
5. Run `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build`; update docs/status notes; report commands/evidence.

### Workflow B — Build an operations screen (frontend)

1. Read `frontend/skill-docs/design-system-writer/DESIGN.md`, `skills/api-spec-writer/API.md`, `frontend/skill-docs/01-architecture.md` through `14-agent-setup.md`, `.commandcode/skills/frontend-feature/SKILL.md`.
2. Check `frontend/skill-docs/04-components.md` for reuse; create only needed cold-chain components with naming conventions, tokens and layer imports.
3. Implement service + page wiring to the real backend; handle loading/empty/error/pending/conflict/success states; accessible labels/focus.
4. Update registries/docs (`04-components.md`, `06-services.md`, `11-roadmap.md`) in the same change.
5. Review `frontend/skill-docs/13-review-checklist.md` and run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`.

### Workflow C — Rescue planner + approval

1. Read FR-04/FR-05/FR-06, `skills/backend-writer/DATABASE.md` transactions, `skills/api-spec-writer/API.md`, `backend.md`.
2. Implement deterministic eligibility filters then scoring with weights in `rescue.planner.ts`, exposing rejected reasons and limitations.
3. Implement approval transaction with conditional `PENDING_APPROVAL` + version check, sorted truck locks, revalidation, atomic source release/destination reservation and audit.
4. Add deterministic planner unit tests and concurrent approval integration tests; prove exactly one dispatch.
5. Verify and report; flag unresolved policy assumptions (breach status, route policy).

### Workflow D — Documentation update

1. Invoke matching doc skill; use assignment docs + existing docs as source.
2. Update only clean Markdown; keep requirements traceable; mark assumptions.
3. Verify links/names/commands against repo files; do not claim unimplemented features work.

## 16. Command Code Project Subagents

Project-specific subagent sources live in `.commandcode/agents/*.md` (Command Code custom agents). The sync script mirrors the same definitions into `.claude/agents/*.md`, `.cursor/agents/*.md`, `.codex/agents/*.toml`, `.gemini/agents/*.md`, `.github/agents/*.agent.md` and `.windsurf/workflows/*.md`. They load on the next turn (no restart), inherit the repository rules and skills, and are invoked by naming the subagent in a request (for example, "use the `code-reviewer` subagent to review the diff") or via `/agents`. The root `AGENTS.md` adapter documents the same table and workflow for every coding agent.

| Subagent             | Use for                                                                      | Scope and write access                                                                      | Follows                                                                                  |
| -------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `frontend-developer` | UI, component, page, layout, service, hook, form or frontend test changes    | Writes under `frontend/` only                                                               | `frontend-feature` skill, `rules/scoped/frontend.md`, `frontend/skill-docs/`             |
| `backend-developer`  | API route, service, model, validation, Prisma or backend test changes        | Writes under `backend/` only                                                                | `backend-feature` skill, `rules/scoped/backend.md`, `backend/skill-docs/`                |
| `tester`             | Running/adding tests, reproducing failures, verifying acceptance criteria    | Writes tests and fixes needed for verification                                              | `skills/testing-writer/TESTING.md`, `skills/plan-writer/PLAN.md`, folder checks          |
| `debugger`           | Diagnosing failing tests/builds, Docker, Prisma/PostgreSQL or runtime errors | Writes the minimal correct fix                                                              | `skills/debugging-writer/DEBUGGING.md`, `rules/`                                         |
| `docs-writer`        | Creating/updating requirement, design and project docs (including READMEs)   | Writes `skills/` output docs and READMEs                                                    | Writer skills mapped in `skills/README.md`, `.commandcode/skills/readme-writer/SKILL.md` |
| `skills-maintainer`  | Auditing/editing/syncing skills, rules and generated adapters                | Writes `rules/`, `.commandcode/skills/`, `.commandcode/agents/` and writer output docs only | `skills/README.md`, `rules/`, `scripts/sync-agent-rules.mjs`                             |
| `code-reviewer`      | Reviewing a diff or changed files before finishing a task                    | Read-only; no edit/write tools                                                              | `AGENTS.md`, `rules/`, `frontend/skill-docs/13-review-checklist.md`, backend checklist   |

Subagents are thin role prompts rather than copies of the rules. Each reads `AGENTS.md`, the matching rule files, the relevant `.commandcode/skills/<name>/SKILL.md` and the project docs before editing, applies the same guardrails as the root agent, and hands off through repository files with a final message listing changes, files touched, commands run, results and any remaining assumptions or blockers. Subagent definitions are maintained by hand only in `.commandcode/agents/*.md`; `scripts/sync-agent-rules.mjs` generates the per-tool copies, so edit only the `.commandcode/agents/` sources and run the sync script when `rules/` or `.commandcode/skills/` changes.

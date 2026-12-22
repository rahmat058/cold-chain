# Shared workflow rules

These rules apply to every coding agent and every folder in this repository.

## Start here

1. Read the task source of truth before changing code:
   - Requirement docs: `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `frontend/skill-docs/design-system-writer/DESIGN.md`.
   - Frontend conventions: `frontend/skill-docs/README.md`, `frontend/skill-docs/01-architecture.md` through `frontend/skill-docs/14-agent-setup.md`, `frontend/skill-docs/03-design-tokens.md`, and `frontend/skill-docs/templates/`.
   - Backend conventions: `backend/README.md`, `backend/skill-docs/README.md`, `backend/skill-docs/templates/`, and `rules/scoped/backend.md`.
   - Skills: all skill sources live under `.commandcode/skills/<name>/SKILL.md`; writer output docs live under `skills/<name>/`, `skills/README.md` maps requirement content to them, and the design guardrail lives in `frontend/skill-docs/design-system-writer/`.
2. Read the existing file before editing it. Never propose changes to code you have not read.
3. For multi-file features, follow the phase order in `skills/plan-writer/PLAN.md`. Do not jump ahead of unfinished invariants; use the matching template from `frontend/skill-docs/templates/` or `backend/skill-docs/templates/`.
4. Do not invent requirements, endpoints, fields, states or UI screens. If something is unclear, flag the assumption instead of silently choosing a new behaviour.

## Scope boundaries

- Core logic only. Do not build authentication, signup, login, JWT, RBAC, user management, payments, external notification providers (email/SMS/push outside the local MailHog booking-confirmation email), real ERP/IoT, live GPS/traffic routing, cloud storage, analytics, Kafka/message queues, microservices or paid AI APIs. Redis is used only for non-authoritative read-response caching (TTL + version invalidation) with RedisInsight for local inspection; no authoritative capacity/idempotency/rescue state may be cached.
- Keep the prototype deterministic and local. Rescue planning is a local heuristic, not a trained model.
- All repository content, comments, docs and commit messages stay in English.
- Preserve the real agent logs in `git-log.md` as required by the assignment. Never rewrite them to look cleaner.

## Verify before done

Run the checks for the folder you changed:

- Frontend: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`. `pnpm check` runs typecheck + lint + format:check + test, but not `build`; run `pnpm build` too. Review `frontend/skill-docs/13-review-checklist.md` structure and token rules before calling frontend work done.
- Backend: `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm build`; use `backend/skill-docs/templates/checklist.md` and `skills/testing-writer/TESTING.md` / `skills/debugging-writer/DEBUGGING.md` for verification/debugging. `pnpm check` runs typecheck + format:check + test, but not `build`; run `pnpm build` too.
- Concurrency and transaction behaviour must be verified against PostgreSQL, never SQLite or mocks.
- Do not claim a feature works unless it was actually run and verified.
- A UI mutation must call the real backend. No fake success states.

## Safety

- Never commit `.env`, `.env.test`, secrets, credentials or local database volumes. Only `.env.example` with safe placeholders may be committed.
- Never push or commit `.env`; backend database links stay in the ignored local `.env`.
- Never expose stack traces, SQL, secrets or raw database errors to clients.
- Do not use destructive git or filesystem actions without explicit approval.
- Do not create git commits unless the user asks.

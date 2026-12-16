# Shared workflow rules

These rules apply to every coding agent and every folder in this repository.

## Start here

1. Read the task source of truth before changing code:
   - Requirement docs: `skills/prd-writer/PRD.md`, `skills/api-spec-writer/API.md`, `skills/backend-writer/DATABASE.md`, `skills/plan-writer/PLAN.md`, `frontend/docs/skills/design-system-writer/DESIGN.md`.
   - Frontend conventions: `frontend/docs/README.md`, `frontend/docs/01-architecture.md` through `frontend/docs/14-agent-setup.md`, `frontend/docs/03-design-tokens.md`, and `frontend/docs/templates/`.
   - Backend conventions: `backend/README.md`, `backend/docs/README.md`, `backend/docs/templates/`, and `rules/scoped/backend.md`.
   - Skills: `skills/README.md` maps requirement content to skill output docs; frontend/design skills live under `frontend/docs/skills/`.
2. Read the existing file before editing it. Never propose changes to code you have not read.
3. For multi-file features, follow the phase order in `skills/plan-writer/PLAN.md`. Do not jump ahead of unfinished invariants; use the matching template from `frontend/docs/templates/` or `backend/docs/templates/`.
4. Do not invent requirements, endpoints, fields, states or UI screens. If something is unclear, flag the assumption instead of silently choosing a new behaviour.

## Scope boundaries

- Core logic only. Do not build authentication, signup, login, JWT, RBAC, payments, notifications, Kafka, Redis, microservices or paid AI APIs.
- Keep the prototype deterministic and local. Rescue planning is a local heuristic, not a trained model.
- All repository content, comments, docs and commit messages stay in English.
- Preserve the real agent logs in `git-log.md` as required by the assignment. Never rewrite them to look cleaner.

## Verify before done

Run the checks for the folder you changed:

- Frontend: `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm check:structure` (or `pnpm check`).
- Backend: `pnpm typecheck`, `pnpm test`, `pnpm build` (or `pnpm check`); use `backend/docs/templates/checklist.md` and `skills/testing-writer/TESTING.md` / `skills/debugging-writer/DEBUGGING.md` for verification/debugging.
- Concurrency and transaction behaviour must be verified against PostgreSQL, never SQLite or mocks.
- Do not claim a feature works unless it was actually run and verified.
- A UI mutation must call the real backend. No fake success states.

## Safety

- Never commit `.env`, `.env.test`, secrets, credentials or local database volumes. Only `.env.example` with safe placeholders may be committed.
- Never push or commit `.env`; backend database links stay in the ignored local `.env`.
- Never expose stack traces, SQL, secrets or raw database errors to clients.
- Do not use destructive git or filesystem actions without explicit approval.
- Do not create git commits unless the user asks.

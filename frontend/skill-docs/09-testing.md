# Testing

Tests sit next to the file they test, same folder, same prefix. Use `.ts` and rename to `.tsx` when the test renders JSX. Vitest and Testing Library are configured in `vitest.config.ts`; run with `pnpm test`.

## Layer tests

| Layer    | File                              | What to test                                                                   |
| -------- | --------------------------------- | ------------------------------------------------------------------------------ |
| atom     | `X.Tests.ts`/`X.Tests.tsx`        | renders default/variant, disabled/pending state, one accessibility attribute   |
| molecule | `X.Tests.tsx`                     | main interaction, validation/error state, accessible name                      |
| organism | `X.Tests.tsx`                     | loading, empty, error and filled states with typed fixtures                    |
| template | `X.Tests.tsx`                     | children land in the right slot; state/error panels                            |
| page     | `X.Tests.tsx`                     | TanStack Query path: loading, empty, error, filled, pending mutation, conflict |
| service  | `X.Tests.ts` in the domain folder | endpoint path, mapper and typed error path; HTTP module mocked                 |
| util     | `X.Tests.ts`                      | one test per branch, no DOM                                                    |

## Rules

| Rule                              | Why                                                     |
| --------------------------------- | ------------------------------------------------------- |
| Test the contract, not the markup | class names change, props do not                        |
| One behaviour per test name       | a failure must say what broke                           |
| No network in a test              | mock the service/http module, never network calls       |
| No snapshot of a whole page       | it hides the one line that changed                      |
| Fixtures match API contracts      | use types aligned with `skills/api-spec-writer/API.md`  |
| Cover all render states           | loading, empty, error, filled, pending, conflict        |
| Assert accessibility              | role/name, labels, keyboard focus, no color-only status |
| Never fake success                | mock failures must render real error/conflict UI        |

## Current state

Vitest and Testing Library are configured (jsdom, setup file, `@/` alias, JSX transform). Marker test files use `it.todo` until each component/page is wired; a marker file is not enough for a completed feature.

To extend coverage:

1. `src/test/setup.ts` loads jest-dom matchers.
2. `src/test/render.tsx` provides `renderWithProviders` wrapped in TanStack Query.
3. Add behavior tests page by page, starting with atoms and molecules.
4. Keep all tests green as part of `pnpm check`.

## Commands

```bash
cd frontend
pnpm test
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
```

## Definition of done

A change is not done when a marker file is still empty for the code that changed.

| Changed                       | Test needed                                                 |
| ----------------------------- | ----------------------------------------------------------- |
| Tailwind class-only change    | no                                                          |
| component with a branch/state | yes, one behavior per branch/state                          |
| service or mapper             | yes, success + typed error path                             |
| page query/mutation           | yes, loading/empty/error/filled + conflict/pending behavior |
| route entry                   | import/render smoke check via page test/fixture             |

Backend integration/concurrency scenarios (idempotency, last-slot booking, concurrent approvals) are covered by backend tests against real PostgreSQL per `skills/testing-writer/TESTING.md` and `.commandcode/skills/backend-feature/SKILL.md`; frontend tests verify the UI surfaces the real backend states and never fakes success.

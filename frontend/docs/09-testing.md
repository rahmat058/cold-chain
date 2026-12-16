# Testing

Tests sit next to the file they test, same folder, same prefix. Use `.ts` and rename to `.tsx` only when the test renders JSX.

| Layer | File | What to test |
|---|---|---|
| atom | `X.Tests.ts` | renders, one variant, one a11y attribute |
| molecule | `X.Tests.ts` | the main interaction, disabled and error state |
| organism | `X.Tests.ts` | loading, ready and empty state with mocks |
| template | `X.Tests.ts` | children land in the right slot |
| page | `X.Tests.ts` | the saga path: requested, succeeded, failed |
| service | `X.Tests.ts` in the domain folder | mapper and error path, network mocked |
| util | `X.Tests.ts` | one test per branch, no DOM |

## Rules

| Rule | Why |
|---|---|
| Test the contract, not the markup | class names change, props do not |
| One behaviour per test name | a failure must say what broke |
| No network in a test | mock the http module, never the fetch call site |
| No snapshot of a whole page | it hides the one line that changed |
| A test that needs data uses `src/mocks` | one data shape, one place |

## Current state

Vitest and Testing Library are installed and configured in `vitest.config.ts` (jsdom, setup file, `@/` alias, JSX transform). Run tests with `pnpm test`. Marker test files use `it.todo` until each component/page is wired.

To extend coverage:

1. Fill `src/test/render.tsx` to wrap a page with the providers (TanStack Query is already wrapped).
2. Add behavior tests page by page, starting with atoms.
3. Keep all tests green as part of `pnpm check`.

## Definition of done

A change is not done when a marker file is still empty for the code that changed.

| Changed | Test needed |
|---|---|
| only a `X.Styles.module.css` | no |
| a component with a branch | yes, one per branch |
| a service or a mapper | yes |
| a page saga path | yes |

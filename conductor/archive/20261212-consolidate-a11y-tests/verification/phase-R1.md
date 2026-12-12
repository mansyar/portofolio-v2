# Phase R1 — Review Fixes (round 1)

- Track: 20261212-consolidate-a11y-tests
- Findings resolved: F1 (Medium)
- Path: trivial-fix fast path (1 finding, 1 file, mechanical)
- Date: 2026-12-12
- Result: PASS

## Fix

`src/hooks/__tests__/use-toast-mutation.test.ts`:

1. `installToastPromiseLifecycle` now mirrors sonner's real settle chain —
   `promise.then(async (data) => { lifecycle.successText = await config.success(data); }).catch(async (err) => { lifecycle.errorText = await config.error(err); })` —
   instead of a two-argument `.then(onFulfilled, onRejected)`. An error thrown
   inside the hook's success callback now routes to the error callback exactly
   as in production sonner (`node_modules/sonner/dist/index.js` `.then(...).catch(...)`),
   instead of becoming an unhandled rejection on the voided derived promise.
2. New test: "routes a throwing onSuccess into the loading-branch error end-state" —
   mutation resolves, `onSuccess` throws; asserts mutation promise still resolves,
   `errorText` is `"$ Could not save: callback boom"`, `successText` undefined,
   `onError` called with the thrown error, `isPending` false.

## Checks

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test` — exit 0.

- Type check: clean.
- Lint/format: 21 pre-existing warnings / 1 info, unchanged; no new diagnostics.
- Tests: 79 files / 679 tests passed (678 + the new F1 test).

# Phase 3 Verification — Issue #45 F4/F5 hardening

- Track: 20261212-consolidate-a11y-tests (Consolidate a11y test harness and trim implementation-detail assertions)
- Phase: 3 — Issue #45 F4/F5 hardening
- Date: 2026-12-12
- Branch: refactor/20261212-consolidate-a11y-tests
- Base commit: db749cd (Phase 2 verified)
- Head commits: c37778a (P3.T1); 67652ee (P3.T2); 3a94ce8 (format fix)
- Result: verified

## Commands

| Layer | Command | Exit | Summary |
|---|---|---|---|
| Targeted (P3.T1) | `pnpm exec vitest run src/hooks/__tests__/use-toast-mutation.test.ts` | 0 | 12 tests passed. |
| Targeted (P3.T2) | `pnpm exec vitest run src/hooks/__tests__/use-media-query.test.ts src/hooks/__tests__/use-toast-mutation.test.ts` | 0 | 20 tests passed (8 media-query + 12 toast-mutation). |
| Type check | `pnpm type-check` (in verification chain) | 0 | `tsc --noEmit` clean. |
| Lint | `pnpm lint` (in verification chain) | 0 | Biome check: 21 pre-existing warnings and 1 biome.json schema-version info note, unchanged from base. First chain attempt failed here with 1 error: the new `installToastPromiseLifecycle` helper in use-toast-mutation.test.ts was not in Biome format; hand-formatted to Biome's expected shape (commit 3a94ce8) and the full chain re-run green. |
| Format | `pnpm format:check` (in verification chain) | 0 | No format errors. Re-run after writing this evidence file (see Notes) and after the last edit. |
| Test | `pnpm test` (in verification chain) | 0 | Vitest: 79 test files passed, 678 tests passed. Up 1 from Phase 2's 677: the new absent-matchMedia test; no test deleted. |
| Coverage | `pnpm test:coverage` (in verification chain) | 0 | Lines 62.14% (2185/3516), Functions 50.51% (486/962), Statements 61.68%, Branches 60.33%. Above the brief floor (55 lines / 42 functions) and the ratcheted `vite.config.ts` floor (59 / 47). |

Verification command run exactly as specified: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:coverage` (exit 0 on the final run).

## Acceptance criteria

| ID | Criterion | Evidence | Status |
|---|---|---|---|
| AC-4 | F4: sonner loading-branch tests drive the settle lifecycle through a mocked `toast.promise` and assert post-settle end-state; manual captured-callback invocation remains only as config-shape pins, never as the lifecycle driver | `installToastPromiseLifecycle()` in use-toast-mutation.test.ts mocks `toast.promise` to attach `promise.then` handlers that invoke the passed success/error callback with the settled value/reason (as sonner does) and record its return text. The four loading tests settle a deferred (or already-rejected) mutation and assert end-state: rendered text (`$ Saved`, default `$ Operation successful`, `$ Could not save: boom`, `$ Operation failed: plain string`), `onSuccess`/`onError` called with the settled value/error, `isPending` false, and `toast.success`/`toast.error` not called. No test invokes a captured callback. While pending, tests assert only config shape sonner received: `loading` text (`$ Saving` / `$ Working`), `typeof success/error === "function"`, and success/error text still undefined. Grep confirms `config.success(`/`config.error(` occur only inside the mock lifecycle driver itself. | Pass |
| AC-5 | F5: absent-`window.matchMedia` contract decided and recorded; if guard chosen, implemented minimally in use-media-query.ts and the absent case tested, without pinning a throw | Decision: **guard chosen** (see "F5 decision" below). `useMediaQuery` now checks `typeof window.matchMedia !== "function"` in both `subscribe` (returns a no-op unsubscribe) and `getSnapshot` (returns `false`, the SSR fallback). New test assigns `window.matchMedia = undefined` (justified as-cast) and asserts the hook returns `false` without throwing and unmounts safely; the existing `afterEach` restores the original. No production behavior change when `matchMedia` is a function. | Pass |
| AC-6 | Coverage floor holds: `pnpm test:coverage` green at or above 55 lines / 42 functions (brief) / 59 / 47 (ratcheted config) | Final chain exit 0 with Lines 62.14% and Functions 50.51%. The absent-case test covers both new guard branches (subscribe and getSnapshot). | Pass |

## P3.T1 — settle-lifecycle sonner tests (c37778a)

- Deleted the `toastPromiseConfig()` helper and every `act(() => { config.success(...) })` / `config.error(...)` manual invocation. The old "Falls back to String(err)" test rejected the mutation with `Error("kaput")` but manually called the error callback with `"plain string"`; it now rejects with the non-Error string `"plain string"` itself, so the production `String(err)` fallback is genuinely reached on settle (`"plain string".message` is undefined).
- `beforeEach` now `mockReset()`s `toast.promise` (not just `clearAllMocks()`) so a lifecycle implementation installed by one loading-branch test cannot leak into the next.
- Test count unchanged (12 in the suite); the four reworked loading tests: success via deferred settle, default success text, error via deferred reject (title now "handles loading-branch errors through the toast.promise settle lifecycle"), and the non-Error `String(err)` fallback.

## F5 decision and rationale (P3.T2, 67652ee)

- **Decision: guard.** When `window.matchMedia` is absent (not a function), `useMediaQuery` returns the SSR fallback `false` and subscribes to nothing, instead of throwing. A throw is deliberately not pinned.
- **Rationale:** (1) Issue #45 names the guard as the expected outcome for F5, with pinning a throw explicitly not the default. (2) Codebase precedent: `typing-effect.tsx` guards reduced-motion the same way (`typeof window.matchMedia !== "function"` → no-op unsubscribe / `false` snapshot), and `TerminalSession` follows it; the guard makes the absent case consistent with the hook's existing SSR fallback rather than a new crash surface in embedded/webview environments lacking `matchMedia`. (3) Minimality (NFR-1): the guard checks only `typeof window.matchMedia !== "function"` — the fuller `window === undefined` branch used in some precedents is omitted because a client-render hook cannot run without `window` in jsdom, so that branch would be untestable dead code pressuring the coverage floor. No other production behavior changes.

## Deviations

- No files outside the Phase 3 Touches were modified. Production change is limited to the absent-matchMedia guard in `src/hooks/use-media-query.ts` (within Touches); the only other changes are the two in-Touches test files and this evidence file.
- One fix-up commit beyond the per-task commits: 3a94ce8 hand-formats the P3.T1 lifecycle helper after the first full-chain run failed `lint` on that formatting (no behavior change; 12 insertions / 14 deletions in the one test file).
- `pnpm format` was not used (not on the allowlist); edits were hand-formatted to Biome style (double quotes, semicolons, LF, line width 100, trailing commas es5, arrow parens always) and `pnpm format:check` passes in the chain. Re-run after writing this evidence file, per brief.

## Notes

- `format:check` was re-run after this evidence file was written; result recorded in the phase report (the evidence commit follows that re-run).
- Test count delta 677 → 678 is exactly the one new absent-matchMedia contract test. No test was deleted; the four sonner loading tests were reworked in place and strengthened (post-settle rendered text, onSuccess/onError end-state, non-Error rejection reaching the `String(err)` fallback on settle).
- The 21 lint warnings / 1 info (biome.json schema version) are pre-existing at base and unchanged (same counts as Phase 1/2 evidence); none are in the touched files.

## Primary verification (orchestrator)

- Re-ran independently at `e0b8742`: type-check clean; lint/format clean (21 pre-existing warnings / 1 info); `pnpm test:coverage` exit 0 with Lines 62.14% (2185/3516), Functions 50.51% (486/962) — identical to delegate numbers, above both the 55/42 spec floor and the ratcheted 59/47 config floor.
- Manual guard checks (phase_guard.py absent from repo): tree clean; diff vs `db749cd` is exactly the two hook test files + `use-media-query.ts` + this evidence file (all inside Phase 3 Touches); production change limited to the F5 guard.
- F5 guard decision and rationale reviewed and accepted; F4 settle-lifecycle rework accepted (no manual callback invocation remains as lifecycle driver).
- Accepted: deviations as documented above (one format fix-up commit).

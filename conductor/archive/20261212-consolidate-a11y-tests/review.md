# Review — Consolidate a11y test harness and trim implementation-detail assertions

- Track: 20261212-consolidate-a11y-tests
- Type: track
- Branch: refactor/20261212-consolidate-a11y-tests
- Range: f7bdb0149907bacdbf28650d56abea53915b7629..HEAD (26 files, 649+/538- excl. conductor/)
- Date: 2026-12-12
- Verdict: PASS WITH FINDINGS
- Review round: 1

## Summary

All FR/NFR/AC met. One Medium test-fidelity gap in the Phase 3 sonner settle mock (F1): the mock's two-argument `.then(onFulfilled, onRejected)` diverges from sonner's `.then(...).catch(...)` chain on the throwing-callback path. No production defects. F1 is mechanical and localized; dispositioned to the trivial-fix fast path (Phase R1).

## Verification

| Layer | Command | Result | Evidence |
|---|---|---|---|
| Type check | `pnpm type-check` | pass | integrated.md @053d0bf (freshness reuse; zero code changed since) |
| Lint | `pnpm lint` | pass (21 pre-existing warnings) | integrated.md |
| Format | `pnpm format:check` | pass | integrated.md |
| Test | `pnpm test` | pass — 79 files / 678 tests | integrated.md |
| Coverage | `pnpm test:coverage` | pass — Lines 62.14%, Functions 50.51% (floors 55/42 spec, 59/47 config) | integrated.md |

## Requirements coverage

| ID | Status | Verified by |
|---|---|---|
| FR-1 | covered | `src/test-utils/a11y-harness.tsx`; 19 suites import it |
| FR-2 | covered | Assertion lines unchanged in Phase 1 diff; suites green |
| FR-3 | covered | Trimmed suites: no CSS-var/class/DOM-structure assertions; behavior replacements in `verification/phase-2.md` |
| FR-4 | covered | `use-toast-mutation.test.ts` settle-lifecycle tests (see F1 for fidelity gap) |
| FR-5 | covered | `use-media-query.ts` guard; absent-case test `use-media-query.test.ts:184-198` |
| NFR-1 | covered | Only production change in range is the FR-5 guard |
| NFR-2 | covered | Deterministic suite (microtask settle, fake timers retained) |
| NFR-3 | covered | Coverage 62.14 / 50.51 above floors |
| AC-1..AC-6 | covered | integrated.md traceability table |

## Findings

### Medium

#### F1 — Sonner settle mock diverges from sonner on throwing success callback

- File: `src/hooks/__tests__/use-toast-mutation.test.ts`
- Line: 77-88
- What: `installToastPromiseLifecycle` uses two-argument `promise.then(onFulfilled, onRejected)`. Real sonner chains `.then(async ...).catch(async ...)` (`node_modules/sonner/dist/index.js:321,377`), so an error thrown inside the hook's success callback routes to the error callback in production; in the mock it rejects the voided derived promise (unhandled rejection) and never reaches the error callback.
- Why: Mock diverges from sonner's settle semantics on that path; a test against it would assert the wrong end-state and could mask an unhandled rejection.
- Fix: Mirror sonner's chain in the mock: `void promise.then(async (data) => { lifecycle.successText = await config.success(data); }).catch(async (err) => { lifecycle.errorText = await config.error(err); });`
- Requirement: FR-4
- Test gap: Add a loading-branch test where `onSuccess` throws; assert error end-state (`errorText`, `onError` called with the thrown error, `isPending` false).
- Disposition: Fix in Phase R1 (trivial-fix fast path).

### Low

None.

## Plan compliance

All 6 tasks implemented and verified; phases P1–P3 carry Result/Checkpoint/Evidence; final diff within the union of phase Touches; no silent drops. Phase 2's two deleted pinning tests are inventoried in `verification/phase-2.md` (no jsdom behavior equivalent).

## Out of scope

- Pre-existing Biome warnings (21) and biome.json schema-version info — unchanged by this track, not introduced by the diff.

## Debt

None deferred. F1 fixed in Phase R1 (see History).

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
|---|---|---|---|---|---|---|
| 1 | PASS WITH FINDINGS | 0 | 0 | 1 | 0 | F1 fixed in Phase R1 (trivial-fix fast path; verification/phase-R1.md) |

## Doc sync

none — no user-facing documentation impacted (internal test harness + minimal matchMedia guard); pre-review doc sync confirmed README/docs contain no test-harness or matchMedia references requiring updates

## Summary

Speeds up the unit suite and makes the coverage gate honest. Convex backend tests now run under the `node` environment via inline Vitest projects (`src/**` stays on jsdom), skipping the jsdom setup tax (~46% of suite Duration → warm runs ~12% faster overall), and the ratcheting coverage floor rises from 40 lines / 30 functions to 55 / 42 against measured actuals of 59.7% / 47.2%. Config-only change: no tests added, moved, or rewritten (71 files / 569 tests before and after), and `pool: "forks"`, `maxWorkers: 4`, `teardownTimeout` untouched.

## Track

- **ID:** `20261212-speed-up-test-harness`
- **Type:** `chore`
- **Spec:** [`conductor/archive/20261212-speed-up-test-harness/spec.md`](conductor/archive/20261212-speed-up-test-harness/spec.md)
- **Plan:** [`conductor/archive/20261212-speed-up-test-harness/plan.md`](conductor/archive/20261212-speed-up-test-harness/plan.md)
- **Review:** [`conductor/archive/20261212-speed-up-test-harness/review.md`](conductor/archive/20261212-speed-up-test-harness/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Harness speed + coverage ratchet | Node-env routing for `convex/**`, guard jsdom-only setup, ratchet floor to 55/42 with measured-baseline comment | verified | `0cedf79` | `environmentMatchGlobs` was removed in Vitest 5; implemented with inline `test.projects` (same intent, same single file). Broadened project includes in review round 1 (`5b9f992`). |

## Requirements

- [x] `FR-1` — Convex tests under node, `src/**` remains jsdom (suite green at 71/569)
- [x] `FR-2` — Thresholds lines 55 / functions 42 with measured-baseline comment in `vite.config.ts`
- [x] `FR-3` — Same-session before/after timing in `verification/phase-1.md` (warm 35.66s → 31.26s/31.65s)
- [x] `NFR-1` — Zero test-semantics change: identical test count, zero test files changed
- [x] `NFR-2` — `pool: "forks"`, `maxWorkers: 4`, `teardownTimeout` unchanged
- [x] `AC-1` — `pnpm test` passes at the base count (measured base 71 files / 569 tests; spec's 505 datum was stale)
- [x] `AC-2` — Convex routed to node in `vite.config.ts` (Vitest 5 projects mechanism)
- [x] `AC-3` — `pnpm test:coverage` passes at 55/42 (actuals 59.7 / 47.2)
- [x] `AC-4` — Timing evidence recorded; after < before on the same machine

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| static | `pnpm type-check` | pass | `conductor/archive/20261212-speed-up-test-harness/verification/integrated.md` |
| static | `pnpm lint` | pass (21 pre-existing warnings, none in touched files) | same |
| static | `pnpm format:check` | pass | `verification/review-fixes.md` |
| unit | `pnpm test` | pass — 71 files / 569 tests | same |
| coverage | `pnpm test:coverage` | pass — lines 59.7% / functions 47.2% vs floor 55/42 | same |
| build | `pnpm build` | pass | `verification/integrated.md` |

## Review

- **Verdict:** `PASS WITH FINDINGS`
- **Rounds:** 1
- **Fixed:** 1 finding (Low — narrow Vitest project includes broadened to Vitest-default-parity patterns, `5b9f992`)
- **Accepted/deferred:** 0

## Deviations and risks

- **Mechanism (AC-2):** `environmentMatchGlobs` does not exist in installed Vitest 5.1.2 (absent from dist types/runtime; probe-proven silently ignored). Used inline `test.projects` with `extends: true` in the same file — FR-1 intent preserved.
- **Test count (NFR-1/AC-1):** Spec assumed 505 tests at base; actual base is 569 (71 files), unchanged before/after. Relative requirement met.
- **AC-4 baseline:** Spec text cited 39.67s; comparator is the same-session measured warm baseline 35.66s, after-change 31.26s/31.65s warm. Timing varies by run/machine; comparisons are same-session only.
- **Risk:** Low. Config-only; jsdom behavior byte-for-byte preserved (setup change is a `typeof window` guard). Broadened includes match Vitest defaults so future test files cannot be silently dropped.

## Follow-ups

- none

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No migrations, feature flags, or data changes. Reverting restores the jsdom-only environment and the 40/30 floor.

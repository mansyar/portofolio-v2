# Integrated Verification — Speed up test harness

- **Track:** `20261212-speed-up-test-harness`
- **Date:** 2026-12-12
- **Branch:** `chore/20261212-speed-up-test-harness`
- **Base commit:** `eb4cdc6703e5dc4328d0c6a1a083bff03e594866` (phase base; track base `main` @ `64a50120b1f0bffcc68a1848fa3ea40e6e6d4139`)
- **Head commit:** `e871019` (state checkpoint; code head `0cedf79`)
- **Result:** `verified`

## Scope

Single-phase track. Integrated verification covers the phase together with the
final-phase layers (static + unit + build), cross-checks every spec acceptance
criterion against phase evidence, and carries forward recorded deviations for
review. No cross-phase interactions exist (one phase); no code changed between
the primary phase re-run (code head `0cedf79`) and this gate except Conductor
state files, so the primary chain results below apply unmodified at head.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | 0 | `tsc --noEmit` clean (primary re-run) |
| lint | `pnpm lint` | 0 | 21 pre-existing warnings, 0 errors; none in touched files |
| format | `pnpm format:check` | 0 | No format errors |
| unit | `pnpm test` | 0 | 71 files / 569 tests pass (primary re-run Duration 42.99s, environment 43%) |
| coverage | `pnpm test:coverage` | 0 | Lines 59.7% ≥ 55 floor, functions 47.2% ≥ 42 floor (statements 59.08%, branches 58.57%) |
| build | `pnpm build` | 0 | Vite client + SSR + Nitro built in ~14s total; pre-existing route-file/chunk-size warnings only |

Primary re-run chain: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:coverage` → exit 0 at code head `0cedf79` (see `## Primary verification` in `phase-1.md`). Build run at integrated gate → exit 0.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Convex tests run under node environment; `src/**` stays jsdom | `test.projects` split in `vite.config.ts`; node-env probe passed for `convex/**`; full suite green (71/569) with src tests under jsdom | pass |
| AC-2 | Environment routing expressed in `vite.config.ts` | Inline `test.projects` in `vite.config.ts` — see Deviations (`environmentMatchGlobs` removed in Vitest 5) | pass (deviation) |
| AC-3 | Coverage thresholds at 55/42 and suite passes | `pnpm test:coverage` exit 0; actuals 59.7 lines / 47.2 functions | pass |
| AC-4 | Timing improves vs pre-change baseline, same session/machine; test count unchanged (NFR-1) | Warm baseline 35.66s → warm after 31.26s / 31.65s (−11–12%); 569 tests / 71 files before and after | pass |

Non-functional checks: NFR-2 holds — `pool: "forks"`, `maxWorkers: 4`,
`teardownTimeout: 1000` untouched (diff-verified). No tests added, moved, or
rewritten; the temporary environment probe was deleted before full runs and
never committed.

## Evidence

- `conductor/tracks/20261212-speed-up-test-harness/verification/phase-1.md` — baseline/after timing, coverage, probe results, primary re-run
- `.conductor/evidence/` — raw baseline, after, coverage, typecheck/lint/format outputs from the phase run (local, uncommitted by design)

## Deviations

1. **Mechanism (AC-2):** spec prescribes `environmentMatchGlobs`, removed in
   Vitest 5 (absent from installed Vitest 5.1.2 types/runtime; grep over
   `node_modules/vitest/dist` → zero hits, re-confirmed by primary). Implemented
   via inline `test.projects` with `extends: true` in `vite.config.ts` — same
   routing, same single-file touch. FR-1 intent preserved.
2. **Test-count expectation:** spec assumed 505 tests at base; actual base is
   569 (71 files), unchanged before/after. NFR-1 holds relative to the real base.

## Notes

- Owner directive (via tower): on the tower's merge decision, merge with a
  merge commit (not squash) to preserve phase checkpoint commits and scaffold
  history on `main`. Recorded in the run file; phase commits are kept
  cumulative (`827a72f`, `eedf207`, `0cedf79`, `e871019`).
- Timing noise: this host runs concurrent projects; the phase evidence uses
  warm-vs-warm same-session comparators (two after-runs agree within 0.4s).
  The primary integrated re-run (42.99s) is a correctness check, not the
  timing comparator.

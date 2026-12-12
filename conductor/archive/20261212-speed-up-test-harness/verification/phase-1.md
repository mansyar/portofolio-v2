# Phase 1 Verification — Harness speed + coverage ratchet

- Track: 20261212-speed-up-test-harness — Speed up test harness: node environment for Convex tests, ratchet coverage floor to current actuals
- Phase: 1 — Harness speed + coverage ratchet
- Date: 2026-12-12
- Branch: chore/20261212-speed-up-test-harness
- Base commit: eb4cdc6703e5dc4328d0c6a1a083bff03e594866
- Head commit: eedf207 (plus this evidence commit)
- Result: **verified** (with one recorded mechanism deviation — see Deviations)

## What changed

- `vite.config.ts` (T1): Convex tests (`convex/**/*.test.ts`, 24 files) run under the
  node environment via inline `test.projects` extending the root config; `src/**`
  tests (`src/**/*.test.{ts,tsx}`, 47 files) stay on jsdom. Pool (`forks`),
  `maxWorkers: 4`, and `teardownTimeout` untouched (NFR-2).
- `vitest.setup.tsx` (T1): the `window.matchMedia` mock is guarded by
  `typeof window !== "undefined"` so node-environment files don't throw; jsdom
  behavior byte-for-byte unchanged (same `Object.defineProperty` when a window
  exists; jest-dom import and `vi.mock` blocks untouched).
- `vite.config.ts` (T2): coverage thresholds ratcheted 40/30 → **55 lines /
  42 functions**; baseline comment rewritten with measured actuals
  (pre-CmdK 57.65/43.84, post-CmdK 59.7/47.2), keeping the
  raise-never-lower guidance.

## Commands

| Layer | Command | Exit | Summary |
|---|---|---|---|
| baseline | `pnpm test` (pre-change, first run after install) | 0 | 71 files / 569 tests pass; Duration 71.25s (cold — excluded as comparator) |
| baseline | `pnpm test` (pre-change, warm) | 0 | 71 / 569 pass; Duration **35.66s** (environment 46%, setup 23%, import 18%, tests 10%, transform 1%, worker 1%) |
| probe | `pnpm exec vitest run convex/__tests__/env-probe.test.ts` | 0 | Temporary probe asserted `typeof window === "undefined"`; failed under jsdom (by design), passed under node project. Deleted before full runs; never committed |
| phase | `pnpm test` (after change, first run) | 0 | 71 / 569 pass; Duration 35.99s (semi-cold: config change busts optimizer cache) |
| phase | `pnpm test` (after change, warm ×2) | 0 | 71 / 569 pass; Duration **31.26s** and **31.65s** (environment 44–45%, setup 24%, import 18%, tests 11%, transform 1%, worker 1%) |
| phase | `pnpm test:coverage` | 0 | Lines **59.7%** ≥ 55, Functions **47.2%** ≥ 42 (Statements 59.08%, Branches 58.57%) — passes at ratcheted floor |
| verify_phase | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| verify_phase | `pnpm lint` | 0 | 21 pre-existing warnings, 0 errors; none in touched files |
| verify_phase | `pnpm format:check` | 0 | No format errors (same 21 pre-existing warnings) |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
|---|---|---|---|
| AC-1 | Convex tests run under node environment; `src/**` stays jsdom | Probe `typeof window === "undefined"` passes for `convex/**` project; full suite green with src tests under jsdom | verified |
| AC-2 | Environment routing expressed in `vite.config.ts` | Inline `test.projects` in `vite.config.ts` — see Deviations (spec-named `environmentMatchGlobs` does not exist in installed Vitest 5.1.2) | verified with deviation |
| AC-3 | Coverage thresholds at 55/42 and suite passes | `pnpm test:coverage` exit 0; actuals 59.7 lines / 47.2 functions | verified |
| AC-4 | Timing improves vs pre-change baseline, same session/machine; test count unchanged (NFR-1) | Warm baseline 35.66s → warm after 31.26s / 31.65s (−11–12%); 569 tests / 71 files before and after | verified |

## Timing detail (FR-3)

| Run | Duration | Env % | Setup % | Import % | Tests % | Files/Tests |
|---|---|---|---|---|---|---|
| Baseline cold (post-install, excluded) | 71.25s | — | — | — | — | 71 / 569 |
| Baseline warm (comparator) | 35.66s | 46% | 23% | 18% | 10% | 71 / 569 |
| After, first run (semi-cold) | 35.99s | 44% | 23% | 19% | 11% | 71 / 569 |
| After warm #1 | 31.26s | 44% | 24% | 18% | 11% | 71 / 569 |
| After warm #2 | 31.65s | 45% | 24% | 18% | 11% | 71 / 569 |

Warm-vs-warm: 35.66s → 31.26–31.65s (−4.0 to −4.4s, ≈ −12%). Environment share
drops slightly in % (46 → 44–45) because the remaining jsdom files dominate;
absolute environment time falls from ~16.4s to ~13.8–14.2s. Note: this host runs
concurrent projects, so single-run timings carry noise — the two warm after-runs
agree within 0.4s and both sit clearly below the baseline.

## Evidence paths

- `.conductor/evidence/baseline-test.txt` — cold baseline run
- `.conductor/evidence/baseline-test-warm.txt` — warm baseline run
- `.conductor/evidence/env-probe.txt` — probe failure under jsdom (first attempt)
- `.conductor/evidence/after-test-projects.txt` — first after run (semi-cold)
- `.conductor/evidence/after-test-projects-warm.txt`, `after-test-projects-warm2.txt` — warm after runs
- `.conductor/evidence/coverage-after.txt` — coverage run at 55/42
- `.conductor/evidence/typecheck.txt`, `lint.txt`, `format-check.txt` — verify_phase layers

## Deviations

1. **Mechanism (AC-2): `environmentMatchGlobs` replaced by inline `test.projects`.**
   The spec prescribes `environmentMatchGlobs`, but that option was removed in
   Vitest 5: it is absent from the installed Vitest 5.1.2 type definitions and
   runtime (verified by searching `node_modules/vitest/dist` `.d.ts` and `.js`
   for `environmentMatchGlobs`/`MatchGlobs` — zero hits; a first attempt using it
   was silently ignored, proven by a temporary environment probe). The supported
   Vitest 5 mechanism for per-area environments is inline `test.projects` with
   `extends: true`, which is what `vite.config.ts` now uses. FR-1 intent (Convex
   → node, src → jsdom, all within `vite.config.ts`) is preserved exactly.
2. **Test-count expectation:** the spec assumed 505 tests at base; the actual base
   count is 569 (71 files). Count is unchanged before/after (569), satisfying
   NFR-1 relative to the real base.

## Notes

- No tests moved, rewritten, or added (NFR-1); the temporary probe file was
  deleted and never committed.
- `pool: "forks"`, `maxWorkers: 4`, `teardownTimeout: 1000` untouched (NFR-2).
- Coverage under projects mode merges correctly: measured actuals (59.7 / 47.2)
  match the spec's post-CmdK gates exactly, with headroom above the 55/42 floor.
- No Convex test relied on a DOM global under node; no edge-case fix beyond the
  setup guard was needed.

## Primary verification

Independently re-run by the primary agent after accepting the phase report
(2026-12-12, same worktree, head `0cedf79`):

- Command: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:coverage`
- Exit: 0 (full chain completed)
- Summary: type-check clean; lint/format:check exit 0 with 21 pre-existing
  warnings (none in touched files); `pnpm test` — 71 files / 569 tests pass,
  Duration 42.99s on this noisier primary rerun (environment 43%);
  `pnpm test:coverage` — 71 / 569 pass, lines 59.7% ≥ 55, functions 47.2% ≥ 42.
- Guard check: clean working tree; changed files within Touches plus this
  evidence file; `environmentMatchGlobs` confirmed absent from installed
  Vitest 5.1.2 dist (zero grep hits), validating the `test.projects` deviation.
- Timing comparator remains the delegate's same-session warm baseline
  (35.66s → 31.26–31.65s); test count unchanged at 569 (spec assumed 505 —
  recorded deviation, NFR-1 holds relative to the real base).

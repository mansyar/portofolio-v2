# Speed up test harness: node environment for Convex tests, ratchet coverage floor to current actuals — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

A config-only chore that runs the Convex backend tests under Vitest's node
environment instead of jsdom, and ratchets the coverage thresholds from
40% lines / 30% functions to 55% / 42% so the gate reflects the measured
post-Cmd+K actuals (59.7% lines / 47.2% functions). Before/after timing
evidence is recorded so the speedup is proven, not assumed.

## Problem / Motivation

Measured 2026-12-12 (test-suite critique): the plain suite (`pnpm test`,
505 tests) takes 39.67s Duration with environment setup at 46%, setup files
23%, imports 19%, and actual test execution only 10%. Roughly 29 of 68 test
files are Convex backend tests that never touch a DOM, yet every one spins
up a jsdom environment. Every phase verification pays this tax.

Separately, the coverage floor (40/30 in `vite.config.ts`) has sat ~18 points
below actuals since the content-API track; the config comment mandates
raising it whenever tests are added, but no track has. The gate therefore
no longer guards against coverage regression.

If unsolved: every future track's verify cycle stays ~40s, and coverage can
silently rot down to the stale floor.

## Goals & Success Metrics

- **Goal:** Convex tests skip jsdom; coverage gate ratcheted to reality.
- **Metric:** Same-machine before/after `pnpm test` Duration (and environment
  share %) recorded in `verification/phase-1.md`; after < before. Full suite
  and `pnpm test:coverage` pass at the new thresholds.

## Scope

### In Scope

- `test.environmentMatchGlobs` mapping `convex/**` tests to the node environment.
- Making `vitest.setup.tsx` environment-safe (it touches `window` directly,
  which throws under node) without changing jsdom behavior.
- Coverage thresholds raised to lines 55 / functions 42, with the baseline
  comment updated to the measured actuals.
- Before/after timing evidence (Duration + breakdown) in the phase evidence file.

### Out of Scope

- Pool changes (`forks` stays — hang guard) and `maxWorkers: 4` (host cap stays).
- Splitting `vitest.setup.tsx` per environment.
- Moving, merging, or rewriting any test file (RM-20/RM-21 own that).
- Adding new tests (RM-19/RM-23 own coverage-gap tests).
- A branches/statements coverage threshold.
- Playwright/e2e (RM-22).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Convex backend tests (`convex/**`) execute under the node environment; `src/**` tests remain under jsdom | must |
| FR-2 | Coverage thresholds are lines 55 / functions 42, and the config comment records the measured baseline they were ratcheted from | must |
| FR-3 | Before/after timing evidence (total Duration and phase breakdown) is recorded in `verification/phase-1.md`, with the baseline captured pre-change in the same session | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Zero test-semantics change: identical assertions and test count vs base (505 tests at base). Environment and thresholds only |
| NFR-2 | Documented host constraints unchanged: `pool: "forks"`, `maxWorkers: 4`, `teardownTimeout` untouched |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | `pnpm test` passes with the same test count as base (505) | FR-1, NFR-1 |
| AC-2 | `environmentMatchGlobs` maps `convex/**` to node in `vite.config.ts`; suite green proves no test depended on jsdom globals | FR-1 |
| AC-3 | `pnpm test:coverage` passes at lines 55 / functions 42 thresholds | FR-2 |
| AC-4 | `verification/phase-1.md` records baseline Duration 39.67s (environment 46%) and after-change Duration + environment share, with after < before on the same machine | FR-3 |

## Edge Cases

- `vitest.setup.tsx` calls `Object.defineProperty(window, "matchMedia", ...)` —
  under the node environment `window` is undefined and setup would throw.
  The setup file must become environment-safe (guard jsdom-only parts)
  with jsdom behavior byte-for-byte preserved.
- A Convex test secretly relying on a DOM global would fail under node;
  AC-1 catches it. Any such case is a minimal in-phase fix or a blocked report,
  never a silent environment revert.
- Timing variance across runs/machines: comparisons are same-session,
  same-machine only (FR-3); AC-4 does not assert a fixed percentage.

## Dependencies

- **Tracks:** none (promoted from RM-18, which lists no dependencies)
- **External:** none

## Open Questions & Assumptions

- **Assumption:** Post-Cmd+K coverage actuals (59.7% lines / 47.2% functions)
  reported by track `20261212-add-cmdk-command-palette` gates are the current
  baseline; thresholds 55/42 keep ~5pt margin under both the pre-CmdK
  measurements (57.65/43.84) and the post-CmdK gates.
- **Assumption:** Baseline Duration is re-measured in-phase (pre-change) rather
  than trusting the critique's 39.67s, to control for machine state.

## References

- Roadmap item RM-18 (`conductor/roadmap.md`)
- 2026-12-12 test-suite critique measurements (Duration breakdown, coverage table)

# Speed up test harness: node environment for Convex tests, ratchet coverage floor to current actuals — Implementation Plan

> **Branch:** `chore/20261212-speed-up-test-harness`
> **Base:** `main` @ `64a50120b1f0bffcc68a1848fa3ea40e6e6d4139`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Harness speed + coverage ratchet

- **Goal:** Convex tests run under node environment, coverage thresholds ratcheted to 55/42, timing improvement evidenced
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, NFR-1, NFR-2, AC-1, AC-2, AC-3, AC-4
- **Touches:** `vite.config.ts`, `vitest.setup.tsx`
- **Verification:** `pnpm test` (green, count unchanged, Duration < baseline) && `pnpm test:coverage` (passes at 55/42)
- **Status:** verified

- [x] **P1.T1: Node environment for Convex tests** — covers: FR-1, FR-3
  - [x] **P1.T1.1: Capture baseline timing** — run `pnpm test` pre-change; record Duration + breakdown % for the evidence file
  - [x] **P1.T1.2: Add environmentMatchGlobs** — map `convex/**` tests to node in `vite.config.ts`; `src/**` stays jsdom (mechanism deviation: inline `test.projects`, `environmentMatchGlobs` removed in Vitest 5 — see evidence)
  - [x] **P1.T1.3: Make setup environment-safe** — guard jsdom-only parts of `vitest.setup.tsx` (window/matchMedia) so node-env files don't throw; jsdom behavior unchanged
- [x] **P1.T2: Ratchet coverage thresholds** — covers: FR-2
  - [x] **P1.T2.1: Raise thresholds to 55/42** — update `vite.config.ts` coverage block and rewrite the baseline comment with measured actuals (pre-CmdK 57.65/43.84, post-CmdK gates 59.7/47.2)

**Result:** verified
**Checkpoint:** 0cedf79
**Evidence:** conductor/tracks/20261212-speed-up-test-harness/verification/phase-1.md

<!--
The primary appends after acceptance:
**Result:** verified
**Checkpoint:** <short-sha>
**Evidence:** conductor/tracks/20261212-speed-up-test-harness/verification/phase-1.md
-->

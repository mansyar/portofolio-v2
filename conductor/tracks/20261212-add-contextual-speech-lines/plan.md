# Add contextual speech lines to pixel companion — Implementation Plan

> **Branch:** `feat/20261212-add-contextual-speech-lines`
> **Base:** `main` @ `c1fa97de2c9c7a73383bd69b4a279f3c077df1ba`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Contextual line selection and tests

- **Goal:** Speech selection implements arrival greeting, spaced generic
  cycling, and rapid-click escalation exactly as specified, proven by tests.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, FR-4, FR-5, AC-1, AC-2, AC-3, AC-4
- **Touches:** `src/components/features/home/PixelCompanion.tsx`,
  `src/components/features/home/__tests__/PixelCompanion.test.tsx`,
  `conductor/tracks/20261212-add-contextual-speech-lines/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** pending

- [ ] **P1.T1: Contextual selection logic** — covers: FR-1, FR-2, FR-3, FR-5 — replace blind cycling in `PixelCompanion.tsx` with deterministic selection: arrival greeting by local hour (first activation after mount or ≥4h idle), spaced generic cycle over the existing six lines verbatim, and rapid-streak escalation (`boop.` → `boop boop.` → `okay, that's enough boops.` capped) with a ≥10s idle reset; preserve bubble timing, hop-once-per-show, walk/bob CSS, and unmount cleanup
- [ ] **P1.T2: Selection tests and final verification** — covers: FR-6 — extend `PixelCompanion.test.tsx` with mocked system time (09:00/13:00/19:00 greeting bands) and fake timers (spaced generic order + wrap, escalation tiers and cap, idle reset to greeting/generic, bubble show/hide regression, existing hop/reduced-motion tests still passing); run the full Phase 1 Verification including build and record results in phase evidence

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 1
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** — covers: <finding ID>
-->

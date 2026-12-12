# Add wrapper hop reaction to pixel companion — Implementation Plan

> **Branch:** `t3/add-wrapper-hop-reaction`
> **Base:** `main` @ `dca9185c0ffe2bd93b45c877fe6804302cc4605a`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Wrapper restructure and hop animation

- **Goal:** Sprite and bubble share one wrapper; a single synchronized hop
  plays when the bubble shows, with all existing timelines untouched.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, AC-1, AC-2, AC-3
- **Touches:** `src/components/features/home/PixelCompanion.tsx`,
  `src/components/features/home/PixelCompanion.css`,
  `conductor/tracks/20261212-add-wrapper-hop-reaction/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: DOM wrapper restructure** — covers: FR-1 — introduce an inner wrapper span inside the button containing both the bubble and sprite spans in `PixelCompanion.tsx`; retarget the bubble's absolute positioning ancestor to the wrapper in `PixelCompanion.css` with identical resting geometry (wrapper fills the button's content box: no padding, same 48×60 footprint)
- [x] **P1.T2: Hop keyframes and speaking selector** — covers: FR-2, FR-3 — add stepped double-bounce hop keyframes (~6px, ~320ms, iteration 1) applied to the wrapper under `.pixel-companion[data-state="speaking"]`; verify by diff that the button walk-position animation and sprite bob/frame-timeline rules are unchanged

**Result:** verified
**Checkpoint:** 099447f
**Evidence:** conductor/tracks/20261212-add-wrapper-hop-reaction/verification/phase-1.md

<!--
The primary appends after acceptance:
**Result:** verified
**Checkpoint:** <short-sha>
**Evidence:** conductor/tracks/20261212-add-wrapper-hop-reaction/verification/phase-1.md
-->

## Phase 2: Reduced motion, tests, and final verification

- **Goal:** Hop respects reduced-motion settings, tests pin the new
  structure/behavior, and the full gate including build passes.
- **Depends on:** Phase 1
- **Covers:** FR-4, FR-5, FR-6, AC-4, AC-5
- **Touches:** `src/components/features/home/PixelCompanion.css`,
  `src/components/features/home/__tests__/PixelCompanion.test.tsx`,
  `conductor/tracks/20261212-add-wrapper-hop-reaction/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P2.T1: Reduced-motion override** — covers: FR-5 — extend the existing `@media (prefers-reduced-motion: reduce)` block so the wrapper hop animation is disabled alongside bob/walk, leaving the static frame and speech activation intact; record CSS grep evidence
- [x] **P2.T2: Tests and final verification** — covers: FR-4, FR-5, FR-6 — extend `PixelCompanion.test.tsx` for wrapper structure (contains sprite + bubble), speaking-state hop hook (wrapper present with speaking state), and speech still working under reduced-motion class expectations; run the full Phase 2 Verification including build and record results in phase evidence

**Result:** verified
**Checkpoint:** c3b3773
**Evidence:** conductor/tracks/20261212-add-wrapper-hop-reaction/verification/phase-2.md

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 2
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** — covers: <finding ID>
-->

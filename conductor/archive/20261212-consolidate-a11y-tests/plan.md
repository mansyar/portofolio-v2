# Consolidate a11y test harness and trim implementation-detail assertions — Implementation Plan

> **Branch:** `refactor/20261212-consolidate-a11y-tests`
> **Base:** `main` @ `f7bdb0149907bacdbf28650d56abea53915b7629`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Shared a11y harness + migration

- **Goal:** One shared harness module exists and all 19 a11y suites run on it with outcome-identical assertions.
- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2
- **Touches:** `src/test-utils/a11y-harness.tsx`, `src/**/*.a11y.test.tsx`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Extract shared harness module** — covers: FR-1
- [x] **P1.T2: Migrate all a11y suites to the harness** — covers: FR-2

<!--
The primary appends after acceptance:
**Result:** verified
**Checkpoint:** <short-sha>
**Evidence:** conductor/tracks/20261212-consolidate-a11y-tests/verification/phase-1.md
-->

## Phase 2: Assertion trims

- **Goal:** The three named suites assert behavior only; no CSS-var, class-string, or DOM-structure assertions remain.
- **Depends on:** Phase 1
- **Covers:** FR-3, AC-3
- **Touches:** `src/components/ui/__tests__/typing-effect.test.tsx`, `src/components/features/home/__tests__/PixelCompanion.test.tsx`, `src/components/features/home/__tests__/TerminalSession.test.tsx`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P2.T1: Trim typing-effect detail assertions** — covers: FR-3
- [x] **P2.T2: Trim PixelCompanion and TerminalSession detail assertions** — covers: FR-3

<!--
The primary appends after acceptance:
**Result:** verified
**Checkpoint:** <short-sha>
**Evidence:** conductor/tracks/20261212-consolidate-a11y-tests/verification/phase-2.md
-->

## Phase 3: Issue #45 F4/F5 hardening

- **Goal:** Sonner loading tests simulate settle lifecycle; absent-matchMedia contract decided, implemented if guard, and tested; coverage floor held.
- **Depends on:** none
- **Covers:** FR-4, FR-5, AC-4, AC-5, AC-6, NFR-1, NFR-2, NFR-3
- **Touches:** `src/hooks/__tests__/use-toast-mutation.test.ts`, `src/hooks/__tests__/use-media-query.test.ts`, `src/hooks/use-media-query.ts`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:coverage`
- **Status:** verified

- [x] **P3.T1: F4 — settle-lifecycle sonner tests** — covers: FR-4
- [x] **P3.T2: F5 — absent-matchMedia contract + test** — covers: FR-5

<!--
The primary appends after acceptance:
**Result:** verified
**Checkpoint:** <short-sha>
**Evidence:** conductor/tracks/20261212-consolidate-a11y-tests/verification/phase-3.md
-->

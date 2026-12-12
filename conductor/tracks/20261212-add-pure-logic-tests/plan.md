# Add tests for untested pure logic — Implementation Plan

> **Branch:** `chore/20261212-add-pure-logic-tests`
> **Base:** `main` @ `159a4d0482c4ec2502379761c53bad4c681fb65b`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Sanitize + validation tests

- **Goal:** Direct unit tests for `src/lib/sanitize.ts` and `convex/lib/validation.ts` pass deterministically, pinning the security-relevant contracts before any dependency bump is reviewed.
- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2 (FR-6 applies to any bug these tests expose)
- **Touches:** `src/lib/__tests__/sanitize.test.ts`, `convex/__tests__/validation.test.ts` (plus `src/lib/sanitize.ts` / `convex/lib/validation.ts` only if an FR-6 fix triggers)
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Sanitize test suite** — covers: FR-1
  - [x] **P1.T1.1: Inventory callers and pin the allow/block contract**
  - [x] **P1.T1.2: Write allow, block (XSS vectors), and malformed-input cases**
- [x] **P1.T2: Validation test suite** — covers: FR-2
  - [x] **P1.T2.1: Accept cases for every exported validator**
  - [x] **P1.T2.2: Reject boundaries (types, lengths, ranges, missing fields)**

## Phase 2: Heading-ids, nav-destinations, and hooks

- **Goal:** The remaining pure modules and all five hooks have deterministic tests with no real timers, sleeps, or network.
- **Depends on:** Phase 1
- **Covers:** FR-3, FR-4, AC-3, AC-4, AC-8 (FR-6 applies to any bug these tests expose)
- **Touches:** `src/lib/__tests__/heading-ids.test.ts`, `src/lib/__tests__/nav-destinations.test.ts`, `src/hooks/__tests__/use-media-query.test.ts`, `src/hooks/__tests__/use-selection.test.ts`, `src/hooks/__tests__/useTheme.test.ts`, `src/hooks/__tests__/use-auth.test.ts`, `src/hooks/__tests__/use-toast-mutation.test.ts`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` (run the suite a second time within the phase to evidence AC-8)
- **Status:** verified

- [x] **P2.T1: Heading-ids and nav-destinations suites** — covers: FR-3
- [x] **P2.T2: Media-query, selection, and theme hook suites** — covers: FR-4
  - [x] **P2.T2.1: `use-media-query` across match/no-match and listener changes (fake timers / matchMedia stub only)**
  - [x] **P2.T2.2: `use-selection` and `useTheme` state transitions**
- [x] **P2.T3: Auth and toast-mutation hook suites** — covers: FR-4
  - [x] **P2.T3.1: `use-auth` against the module-boundary Convex mock**
  - [x] **P2.T3.2: `use-toast-mutation` mutation lifecycle (fake timers where the hook uses them)**

## Phase 3: RM-20 hygiene + coverage ratchet

- **Goal:** Dead test deleted, freshness tests deterministic, shared fake-timer helper adopted, and the coverage floor ratcheted to just below the new actuals.
- **Depends on:** Phase 2
- **Covers:** FR-5, FR-7, AC-5, AC-7
- **Touches:** `convex/__tests__/helpers.test.ts` (delete), `convex/__tests__/dashboard.freshness.test.ts`, `vitest.fake-timers.ts`, `vite.config.ts` (plus test files adopting the shared helper, recorded as deviations if outside this list)
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:coverage`
- **Status:** verified

- [x] **P3.T1: Delete the dead helpers test** — covers: FR-5
  - [x] **P3.T1.1: Confirm nothing imports `convex/__tests__/helpers.test.ts`, then delete it**
- [x] **P3.T2: Determinism hardening** — covers: FR-5
  - [x] **P3.T2.1: `setSystemTime` in the dashboard freshness tests**
  - [x] **P3.T2.2: Shared fake-timer helper (`vitest.fake-timers.ts`) adopted where setup is duplicated**
- [x] **P3.T3: Ratchet the coverage floor** — covers: FR-7
  - [x] **P3.T3.1: Measure actuals, raise thresholds to just below them, update the measured-baseline comment**

# Consolidate a11y test harness and trim implementation-detail assertions — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Consolidate the 19 `.a11y.test.tsx` suites behind one shared harness module, trim implementation-detail assertions in the typing-effect, PixelCompanion, and TerminalSession suites, and fold in issue #45's F4/F5 test-hardening items. Promotes roadmap item RM-21.

## Problem / Motivation

Each a11y suite re-implements ConvexClient/router/provider scaffolding — the largest duplicated cluster in the test suite — so every new a11y suite copies the boilerplate again. Separately, typing-effect, PixelCompanion, and TerminalSession pin CSS-var values, Tailwind class strings, and DOM structure that break on harmless restyles while adding little behavioral signal. If unsolved, harness drift accumulates per file and cosmetic UI changes keep breaking behavior tests.

## Goals & Success Metrics

- **Goal:** One shared harness module used by all a11y suites; implementation-detail assertions removed with behavior coverage kept; #45 F4/F5 hardened.
- **Metric:** Full verify chain green (`pnpm type-check && pnpm lint && pnpm format:check && pnpm test`); no per-file duplicate scaffolding remains outside documented exceptions; coverage stays at or above the 55 lines / 42 functions floor.

## Scope

### In Scope

- One shared harness module for the common ConvexClient/router/provider setup, composable via options for per-suite variations.
- Migrate all 19 `.a11y.test.tsx` suites to the harness with outcome-identical a11y assertions.
- Trim implementation-detail assertions (CSS-var values, Tailwind class strings, DOM structure) in typing-effect, PixelCompanion, and TerminalSession; add behavior-level replacements where a trimmed assertion was the only coverage of a behavior.
- F4 (issue #45): sonner loading-branch tests in `use-toast-mutation.test.ts` drive the settle lifecycle through a mocked `toast.promise` and assert end-state; manual captured-callback invocation kept only as config-shape pins.
- F5 (issue #45): decide the absent-`window.matchMedia` contract for `use-media-query` (guard expected; do not pin a throw by default), implement the guard if chosen, and test the absent case.

### Out of Scope

- F2 (issue #45): DOMPurify `data:text/html` retention decision — belongs to the Dependabot #25 (isomorphic-dompurify 2→4) review, per #45 itself.
- Issue #44: TableOfContents heading slug/dedupe sharing (separate bug fix).
- Playwright/e2e (RM-22) and editor/form coverage depth (RM-23).
- Coverage ratchet: hold the current 55/42 floor; no threshold change unless measured actuals move materially (then ratchet to just below actuals with a comment).
- Production behavior changes beyond a possible `matchMedia` guard under FR-5.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | One shared harness module provides the common a11y scaffolding (ConvexClient/router/provider setup); all 19 a11y suites import it, and no per-file duplicate scaffolding remains outside documented exceptions | must |
| FR-2 | A11y assertions are preserved through the migration with identical outcomes (same violations caught, same passes) | must |
| FR-3 | Implementation-detail assertions (CSS-var values, class strings, DOM structure) are removed from typing-effect, PixelCompanion, and TerminalSession; where a trimmed assertion was the only coverage of a behavior, a behavior-level replacement covers it | must |
| FR-4 | use-toast-mutation loading tests simulate sonner's settle lifecycle via a mocked `toast.promise` and assert end-state; manual callback invocation remains only as config-shape pins | must |
| FR-5 | The absent-`window.matchMedia` contract for `use-media-query` is decided and recorded; if guard is chosen it is implemented minimally, and the absent case is tested (a throw is not pinned by default) | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No production behavior change, except a possible minimal `matchMedia` guard under FR-5 |
| NFR-2 | Tests stay deterministic: no new real timers, sleeps, or waits introduced (virtual timers only, per existing convention) |
| NFR-3 | Coverage remains at or above the current floor: 55 lines / 42 functions (`pnpm test:coverage` green) |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | All 19 a11y suites pass using the shared harness | FR-1, FR-2 |
| AC-2 | No per-file ConvexClient/router/provider scaffolding duplication remains, except documented per-suite exceptions | FR-1 |
| AC-3 | typing-effect, PixelCompanion, and TerminalSession suites contain no CSS-var-value, class-string, or DOM-structure assertions; behavior replacements exist where a trimmed assertion was sole behavior coverage | FR-3 |
| AC-4 | F4 tests assert post-settle end-state via mocked `toast.promise`; manual-callback tests, if any remain, are config-shape pins only | FR-4 |
| AC-5 | Absent-`matchMedia` contract is tested and the decision recorded in phase evidence | FR-5 |
| AC-6 | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` green; `pnpm test:coverage` at or above the 55/42 floor | NFR-2, NFR-3 |

## Edge Cases

- Per-suite harness variations (extra providers or mocks) are composed via harness options, not force-fitted; a suite that genuinely cannot use the harness documents why (AC-2 exception).
- A trimmed detail assertion that turns out to be sole behavior coverage gets a behavior-level replacement in the same phase (FR-3), not a silent coverage loss.
- The absent-`matchMedia` decision (guard vs throw) is recorded with rationale in phase-3 evidence; guard is the expected outcome per issue #45.

## Dependencies

- **Tracks:** none (RM-20 was folded into `20261212-add-pure-logic-tests` and is complete)
- **External:** none

## Open Questions & Assumptions

- **Assumption:** The harness lives in a dedicated test-utils module (exact path fixed in `plan.md`); suites keep their files and assertions, only the scaffolding moves.
- **Assumption:** Test count may decrease by the number of intentionally removed detail assertions; all remaining tests must pass.
- **Question:** none blocking.

## References

- Roadmap item RM-21 (`conductor/roadmap.md`)
- Issue #45 (F4/F5 fold-in; F2 explicitly deferred to Dependabot #25)
- Test-suite critique (2026-12-12): a11y scaffolding duplication, implementation-detail assertions in typing-effect/PixelCompanion/TerminalSession
- `vitest.setup.tsx` (current global test setup the harness composes with)

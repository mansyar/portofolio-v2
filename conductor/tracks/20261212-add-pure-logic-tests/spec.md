# Add tests for untested pure logic — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Close the coverage gaps identified in the 2026-12-12 test-suite critique for
pure, security-relevant modules — `src/lib/sanitize.ts`, `convex/lib/validation.ts`,
`src/lib/heading-ids.ts`, `src/lib/nav-destinations.ts`, and the five hooks in
`src/hooks/` — folding in the RM-20 hygiene items (dead-test deletion and
determinism hardening). Small bugs the new tests expose are fixed in-track with
regression tests; the coverage floor is ratcheted to just below the new measured
actuals.

## Problem / Motivation

`src/lib/sanitize.ts` — the XSS guard for rendered content — sits at 0% coverage,
so neither its allowlist nor its blocking behavior is pinned by any test; the
pending isomorphic-dompurify 2→4 major bump (Dependabot #25) cannot be reviewed
safely without them. `convex/lib/validation.ts`, `heading-ids.ts`,
`nav-destinations.ts`, and all five hooks (`use-auth`, `use-media-query`,
`use-selection`, `use-toast-mutation`, `useTheme`) are likewise untested.
Meanwhile `convex/__tests__/helpers.test.ts` tests a local copy of a helper —
zero production code — giving false confidence, and the freshness tests depend
on the real `Date.now()` clock.

## Goals & Success Metrics

- **Goal:** every named module has direct, deterministic unit tests; the suite
  stays green with zero unintended behavior change; the coverage floor rises to
  just below the new actuals.
- **Metric:** `pnpm test:coverage` passes at a floor above 55 lines / 42
  functions; each named module has a passing suite; repeat runs are green.

## Scope

### In Scope

- Tests for `src/lib/sanitize.ts` (allow/block contract, XSS vectors, malformed input)
- Tests for `convex/lib/validation.ts` (accept cases and reject boundaries)
- Tests for `src/lib/heading-ids.ts` and `src/lib/nav-destinations.ts`
- Tests for the five hooks in `src/hooks/`, deterministic (fake timers where
  needed, no real waits); Convex mocked at the module boundary per workflow
- RM-20 hygiene: delete `convex/__tests__/helpers.test.ts`; use `setSystemTime`
  in `convex/__tests__/dashboard.freshness.test.ts`; add and adopt a shared
  fake-timer helper where timer setup is duplicated
- Small correctness fixes exposed by the new tests, each with a regression test
  (FR-6); larger findings become GitHub issues
- Ratchet the Vite coverage floor to just below the new measured actuals, with
  an updated measured-baseline comment in `vite.config.ts`

### Out of Scope

- RM-21 a11y harness consolidation and implementation-detail assertion trims
- RM-22 Playwright/browser smoke tests
- RM-23 RichTextEditor / BlogPostForm coverage depth
- Dependabot bumps (#24–#28) — tests de-risk #25, but merging bumps stays the
  owner review queue
- Any new production feature or behavior change beyond FR-6 fixes

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | A test suite for `src/lib/sanitize.ts` pins its allow/block contract: allowed markup survives, dangerous tags/attributes/URLs are stripped, and malformed or empty input is handled without throwing. | must |
| FR-2 | A test suite for `convex/lib/validation.ts` pins accept cases and reject boundaries (types, lengths, ranges) for every exported validator. | must |
| FR-3 | Test suites for `src/lib/heading-ids.ts` and `src/lib/nav-destinations.ts` pin their pure behavior (ID generation/deduplication; destination list shape and ordering assumptions callers rely on). | must |
| FR-4 | Test suites for the five hooks in `src/hooks/` cover their deterministic behavior; no real timers, sleeps, network, or live Convex. | must |
| FR-5 | RM-20 hygiene lands: `convex/__tests__/helpers.test.ts` is deleted, freshness tests use `setSystemTime`, and a shared fake-timer helper replaces duplicated timer setup. | must |
| FR-6 | Any production-code change in this track is a small correctness fix exposed by a new test, accompanied by that regression test; larger findings are filed as issues, not fixed inline. | must |
| FR-7 | The Vite coverage floor is ratcheted up to just below the measured post-track actuals, with the measured-baseline comment in `vite.config.ts` updated to match. | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Zero unintended behavior change: apart from FR-6 fixes, the production diff is empty and every pre-existing test keeps its semantics. |
| NFR-2 | Tests are fast and deterministic: no real timers/waits, no network, no live services; module-boundary mocks only, per `conductor/workflow.md`. |
| NFR-3 | The coverage ratchet only moves up, and only to just below measured actuals — never lowered, never set above what the suite actually achieves. |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | `src/lib/__tests__/sanitize.test.ts` exists and passes, covering the named allow cases, block cases (script/event-handler/`javascript:` vectors), and malformed/empty inputs. | FR-1 |
| AC-2 | `convex/__tests__/validation.test.ts` exists and passes, with at least one accept and one reject case per exported validator. | FR-2 |
| AC-3 | Suites for `heading-ids` and `nav-destinations` exist and pass. | FR-3 |
| AC-4 | Suites for all five hooks exist and pass. | FR-4 |
| AC-5 | `convex/__tests__/helpers.test.ts` is deleted (and nothing imports it); freshness tests call `setSystemTime`; duplicated fake-timer setup is replaced by the shared helper. | FR-5 |
| AC-6 | Every production-code change carries a regression test that fails before the fix and passes after; if no production change was needed, the diff is tests/config only. | FR-6 |
| AC-7 | `pnpm test:coverage` passes at a floor strictly above 55 lines / 42 functions and at or below the measured actuals. | FR-7 |
| AC-8 | The full suite passes on repeated runs with no new real-timer waits, sleeps, or network use introduced. | FR-4 |

## Edge Cases

- Sanitize: empty string, non-string-shaped input, nested/malformed tags, uppercase or mixed-case dangerous schemes
- Validation: boundary lengths/values (exactly at limit, one past), wrong types, missing fields
- `use-media-query`: behavior when `window.matchMedia` is absent or changes
- Timer leakage: the shared fake-timer helper must restore real timers between tests so suites stay independent
- Deleting `helpers.test.ts`: confirm no other file imports from it before removal

## Dependencies

- **Tracks:** none (RM-18 is merged, providing the node environment for Convex tests)
- **External:** none

## Open Questions & Assumptions

- **Assumption:** sanitize's intended contract is inferred from its current callers; where a caller's expectation and the implementation disagree, FR-6 governs (small fix with regression test, or a filed issue).
- **Assumption:** all five hooks are testable deterministically with module-boundary mocks (notably `use-auth` against the globally mocked Convex client in `vitest.setup.tsx`); any hook that proves to need a live service is documented and filed, not forced.

## References

- Roadmap RM-19 (promoted) and RM-20 (folded in) in `conductor/roadmap.md`
- Test-suite critique, 2026-12-12 (this session)
- `conductor/workflow.md` — coverage ratchet rules and verification strategy

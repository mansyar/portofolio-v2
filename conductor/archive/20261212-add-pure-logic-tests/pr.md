## Summary

Adds deterministic test suites for the untested pure logic (sanitize, validation, heading-ids/nav-destinations, and five hooks), performs the RM-20 test hygiene (dead test deletion, frozen-clock freshness tests, shared fake-timer helper), ratchets the coverage floor 55/42 → 59/47, and lands one minimal FR-6 fix (unique heading-id suffixing) with regression tests.

## Track

- **ID:** `20261212-add-pure-logic-tests`
- **Type:** `chore`
- **Spec:** [`conductor/archive/20261212-add-pure-logic-tests/spec.md`](conductor/archive/20261212-add-pure-logic-tests/spec.md)
- **Plan:** [`conductor/archive/20261212-add-pure-logic-tests/plan.md`](conductor/archive/20261212-add-pure-logic-tests/plan.md)
- **Review:** [`conductor/archive/20261212-add-pure-logic-tests/review.md`](conductor/archive/20261212-add-pure-logic-tests/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Sanitize + validation suites | Pin allow/block and accept/reject contracts | verified | `8656e17` | AC-2 override: spec's slug/email/URL validators do not exist in `convex/lib/validation.ts`; suite pins actual exports (review-accepted) |
| 2: Heading-ids, nav-destinations, hooks | Pin FR-3 derivations and FR-4 hook behavior | verified | `28f1ace` | FR-6 fix: heading-id dedup suffixing (`c84f7a9`, red→green regression tests); only production change |
| 3: RM-20 hygiene + coverage ratchet | Delete dead test, freeze freshness clock, shared fake-timer helper, ratchet floor | verified | `cabd9c3` | Helper adopted in 4 additional suites (recorded deviations); floor 59/47 vs measured 61.79/49.73 |

## Requirements

- [x] `FR-1` — sanitize allow/block contract pinned (test: `src/lib/__tests__/sanitize.test.ts`)
- [x] `FR-2` — validation accept/reject pinned for actual exports (test: `convex/__tests__/validation.test.ts`) — see deviation below
- [x] `FR-3` — heading-ids + nav-destinations derivations pinned (tests: `src/lib/__tests__/heading-ids.test.ts`, `nav-destinations.test.ts`)
- [x] `FR-4` — five hooks pinned deterministically (tests: `src/hooks/__tests__/use-media-query.test.ts`, `use-selection.test.ts`, `useTheme.test.ts`, `use-auth.test.ts`, `use-toast-mutation.test.ts`)
- [x] `FR-5` — RM-20 hygiene: dead `helpers.test.ts` deleted, freshness tests frozen via `setSystemTime`, shared `vitest.fake-timers.ts`
- [x] `FR-6` — small fixes only, with regression tests (heading-id dedup; DOMPurify finding deliberately unchanged)
- [x] `FR-7` — coverage floor ratcheted above 55/42, at/below actuals (59/47 vs 61.79/49.73)
- [x] `AC-1`–`AC-8` — see Deviations for AC-2; all others covered (evidence: `verification/integrated.md`)

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261212-add-pure-logic-tests/verification/integrated.md` |
| lint | `pnpm lint` | pass (21 pre-existing warnings in untouched files) | same |
| format | `pnpm format:check` | pass | same |
| unit | `pnpm test` | pass — 79 files / 679 tests | same |
| coverage | `pnpm test:coverage` | pass — lines 61.79%, functions 49.73% (floor 59/47) | same |

## Review

- **Verdict:** `PASS-WITH-OVERRIDES`
- **Rounds:** 1
- **Fixed:** 1 finding (F3 doc-sync: `workflow.md` + `tech-stack.md` floor → 59/47)
- **Accepted/deferred:** 4 findings filed as issues (see Follow-ups)

## Deviations and risks

- **AC-2 scope:** the spec enumerated slug/email/URL validators that do not exist in `convex/lib/validation.ts`; the suite pins the module's actual exports (MIME allowlist, size caps, `formatFileSize`). Review-accepted override, not a spec failure — the spec requires coverage of every exported validator, which the suite provides.
- **Helper adoption:** 4 files outside the plan touches list adopted the shared fake-timer helper where setup was genuinely duplicated (recorded in `verification/phase-3.md`); behavior-identical swaps.
- **DOMPurify finding:** current config retains `data:text/html` URIs in `<img src>` (inert in img context). Deliberately not pinned and not changed in this tests-only track; explicit decision deferred to the Dependabot #25 review (issue #45).
- **Heading-id behavior change:** duplicate headings now receive suffixed unique ids (`-1`, `-2`, ...). First occurrence keeps the exact pre-fix id, so existing single-heading documents are unaffected; document-internal anchors for repeats change from colliding to correct.

## Follow-ups

- #44 — `TableOfContents.tsx` replicates slug logic without dedup; share heading-ids logic + duplicate-heading TOC test
- #45 — Grouped lows: DOMPurify `data:text/html` img decision at Dependabot #25; settle-driven toast-promise mock hardening; absent-`matchMedia` contract decision

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No migrations, feature flags, or data changes. Reverting restores the deleted dead test file and the 55/42 floor; the heading-ids dedup fix reverts with the code change.

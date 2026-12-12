# Integrated Verification — Add tests for untested pure logic

- **Track:** `20261212-add-pure-logic-tests`
- **Date:** 2026-12-12
- **Branch:** `chore/20261212-add-pure-logic-tests`
- **Base commit:** `159a4d0482c4ec2502379761c53bad4c681fb65b` (track base_sha)
- **Head commit:** `cabd9c3` (pre-integrated; this file committed on top)
- **Result:** `verified`

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | 0 | clean, no diagnostics |
| lint | `pnpm lint` | 0 | 21 pre-existing warnings + 1 info in untouched files; none in new files |
| format | `pnpm format:check` | 0 | clean |
| unit | `pnpm test` | 0 | 79 files / 679 tests passed |
| coverage | `pnpm test:coverage` | 0 | lines 61.79% (2153/3484), functions 49.73% (471/947); above new 59/47 floor |

Run by the primary on the final tree after all three phases verified.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | sanitize allow/block contract pinned | `src/lib/__tests__/sanitize.test.ts`; `verification/phase-1.md` | pass |
| AC-2 | validation accept/reject pinned | `convex/__tests__/validation.test.ts`; `verification/phase-1.md` (deviation: spec's slug/email/URL validators do not exist in `convex/lib/validation.ts`; suite pins the module's actual exports — MIME allowlist, size caps, `formatFileSize`) | pass (override candidate for review) |
| AC-3 | heading-ids + nav-destinations suites | `src/lib/__tests__/heading-ids.test.ts`, `nav-destinations.test.ts`; `verification/phase-2.md` | pass |
| AC-4 | five hook suites deterministic | `src/hooks/__tests__/` (use-media-query, use-selection, useTheme, use-auth, use-toast-mutation); `verification/phase-2.md` | pass |
| AC-5 | RM-20 hygiene | dead `helpers.test.ts` deleted with import proof; freshness tests frozen at `NOW` with exact age-250 assertion; shared `vitest.fake-timers.ts` adopted at genuine duplication sites; `verification/phase-3.md` | pass |
| AC-6 | small fixes only, with regression tests | one fix: `heading-ids` unique-id suffix dedup (`c84f7a9`, red→green regression tests). DOMPurify `data:text/html` `<img src>` retention deliberately NOT changed/pinned (inert; decision deferred to Dependabot #25 review) | pass (finding carried to review) |
| AC-7 | coverage ratchet above old floor, ≤ actuals | 55→59 lines, 42→47 functions vs measured 61.79/49.73 (`0a6904b`); `verification/phase-3.md` | pass |
| AC-8 | repeat-run determinism | Phase 2 primary double-run identical 681/681; Phase 3 coverage measured identical across two runs; integrated run above | pass |

## Evidence

- `conductor/tracks/20261212-add-pure-logic-tests/verification/phase-1.md`
- `conductor/tracks/20261212-add-pure-logic-tests/verification/phase-2.md`
- `conductor/tracks/20261212-add-pure-logic-tests/verification/phase-3.md`

## Deviations

- AC-2 scope deviation: spec enumerated validators absent from the codebase; suite covers `convex/lib/validation.ts` actual exports. Carried to review as override candidate.
- Phase 3 helper adoption touched 4 files outside the plan touches list (recorded in `phase-3.md`).
- FR-6 fix in `src/lib/heading-ids.ts` is the only production-code change in the track (see AC-6).

## Notes

- Full-track diff vs base: 27 files, +2309/−80 (test suites, one small fix, coverage config, conductor state).
- Follow-ups recorded in phase evidence: `TableOfContents.tsx` slug-logic duplication without dedup; DOMPurify `data:text/html` `<img src>` retention decision at Dependabot #25.
- `conductor/workflow.md` coverage gate (55/42) and baseline text are stale after the ratchet; updated at doc-sync.

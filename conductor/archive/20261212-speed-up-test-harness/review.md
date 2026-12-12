# Review: Speed up test harness

- **Track:** `20261212-speed-up-test-harness`
- **Type:** `chore`
- **Branch:** `chore/20261212-speed-up-test-harness`
- **Range:** `64a50120b1f0bffcc68a1848fa3ea40e6e6d4139..5b9f992`
- **Date:** `2026-12-12`
- **Verdict:** `PASS WITH FINDINGS`

## Summary

The diff is surgical and correct: Convex backend tests run under the node
environment via inline Vitest projects, `src/**` tests stay on jsdom, the
`matchMedia` setup is window-guarded with jsdom behavior preserved, and the
coverage floor is ratcheted to 55 lines / 42 functions with an accurate
measured-baseline comment. All three recorded deviations were independently
assessed as justified (Vitest 5 removed `environmentMatchGlobs`; the spec's
505-test base datum is stale against the actual 569; the AC-4 baseline follows
the spec's own same-session re-measure instruction). One Low finding (F1,
narrow project includes) was fixed in round 1 with no change to current-tree
behavior.

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| static | `pnpm type-check` | pass | `verification/integrated.md` |
| static | `pnpm lint` | pass (21 pre-existing warnings, none in touched files) | `verification/integrated.md` |
| static | `pnpm format:check` | pass (re-run after fix) | `verification/review-fixes.md` |
| unit | `pnpm test` | pass — 71 files / 569 tests (re-run after fix, identical count) | `verification/review-fixes.md` |
| coverage | `pnpm test:coverage` | pass — lines 59.7% ≥ 55, functions 47.2% ≥ 42 (re-run after fix) | `verification/review-fixes.md` |
| build | `pnpm build` | pass | `verification/integrated.md` |

Freshness: integrated verification ran at `f43882e`; the only later code change
is the round-1 include broadening, re-verified above. Check results reused per
review skill §3.1.

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1 | `pnpm test` 71/569 green under node-env projects; probe evidence in `verification/phase-1.md` | covered |
| FR-2 | P1.T2 | `pnpm test:coverage` exit 0 at 55/42; baseline comment in `vite.config.ts` | covered |
| FR-3 | P1.T1.1 | Same-session timing table in `verification/phase-1.md` (warm 35.66s → 31.26s/31.65s) | covered |
| NFR-1 | all tasks | 569 tests identical before/after; zero test-file changes in diff | covered (spec's 505 base datum superseded by measured 569) |
| NFR-2 | P1.T1 | Diff inspection: `pool: "forks"`, `maxWorkers: 4`, `teardownTimeout: 1000` untouched | covered |
| AC-1 | P1.T1 | `pnpm test` same count as measured base (71/569) | covered (count deviation, justified) |
| AC-2 | P1.T1 | `test.projects` node routing in `vite.config.ts` — `environmentMatchGlobs` absent from Vitest 5.1.2 dist (verified zero hits + runtime probe) | covered (mechanism deviation, justified) |
| AC-3 | P1.T2 | `pnpm test:coverage` exit 0 | covered |
| AC-4 | P1.T1.1/T1 | `verification/phase-1.md` records warm baseline and after-change Duration + environment share; after < before | covered (baseline-number deviation, justified) |

Note: `verification/phase-1.md` renumbers AC-1/AC-2 relative to `spec.md`;
evidence covers both readings — documentation drift only, no evidence gap.

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- <none>

### Low

- **F1 — Narrow Vitest project includes**
  - **File:** `vite.config.ts:34` (and `:42`)
  - **What:** Project includes matched today's tree exactly (24 convex + 47 src = 71 files) but a future `convex/**/*.test.tsx`, `*.spec.*`, or `.js/.jsx` test would match neither project and be silently dropped from `pnpm test` and coverage.
  - **Why:** FR-1 intent is per-area environments; narrowed globs turn a misplaced future test into a silent non-run instead of a visible failure, weakening the gate this track ratchets.
  - **Fix:** Broaden both includes to `**/*.{test,spec}.{ts,tsx,js,jsx}` in their areas. **Done in round 1** (`5b9f992`); suite count and coverage identical after the change.
  - **Requirement:** FR-1
  - **Test gap:** None added — the broadened patterns mirror Vitest defaults; the 71-file count comparison remains the tripwire and is now backed by default-parity discovery.

## Overrides

- <none>

## Plan compliance

Compliant. Code diff touches only `vite.config.ts` and `vitest.setup.tsx`,
matching plan Touches; all other files are Conductor state/docs. P1.T1.1
baseline, P1.T1.2 routing (mechanism deviation recorded in `plan.md`), P1.T1.3
guarded setup, and P1.T2.1 thresholds with rewritten baseline comment are all
evidenced in `verification/phase-1.md` / `verification/integrated.md`. No task
marked complete without verification.

## Out of scope

- Splitting `vitest.setup.tsx` per environment and pool/`maxWorkers` changes — explicitly out of scope in `spec.md`.
- Branches/statements thresholds and Playwright (RM-22) — out of scope per spec.

## Debt

- <none — the one Low finding was fixed in round 1; no new tech-debt issues created>

## Doc sync

`updated` — Pre-review sync (`84e4aa4`) updated the `conductor/tech-stack.md`
test/coverage rows. Post-review sync (`5b9f992`, same commit as the F1 fix)
corrected remaining stale 40/30 floor statements in `conductor/workflow.md`
(config block + ratchet prose) and `conductor/tech-stack.md` Open Questions.
No product-facing docs describe this internal test-harness behavior.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS WITH FINDINGS | 0 | 0 | 0 | 1 | 1 |

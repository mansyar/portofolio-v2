## Summary

Burns down the five open tech-debt issues — #3 (sub-AA contrast pairs
R1–R7), #6 (unbounded blog pagination counts), #13 (missing fade-in
animation), #14 (stale coverage/docs), #15 (desktop/mobile header parity) —
and deletes the three stale branches. Contrast fixes carry measured
ratios at or above 4.5:1 in both themes; pagination is now a bounded
`hasNext` probe with prev/next UI; review round 1 found five real defects
in the first pass (dead CSS utilities, two new contrast misses, a11y
regressions) fixed and re-reviewed in round 2.

Closes #3
Closes #6
Closes #13
Closes #14
Closes #15

## Track

- **ID:** `20261210-burn-down-tech-debt-issues`
- **Type:** `chore`
- **Spec:** [`conductor/archive/20261210-burn-down-tech-debt-issues/spec.md`](conductor/archive/20261210-burn-down-tech-debt-issues/spec.md)
- **Plan:** [`conductor/archive/20261210-burn-down-tech-debt-issues/plan.md`](conductor/archive/20261210-burn-down-tech-debt-issues/plan.md)
- **Review:** [`conductor/archive/20261210-burn-down-tech-debt-issues/review.md`](conductor/archive/20261210-burn-down-tech-debt-issues/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Quick wins, docs, and hygiene | FR-2, FR-5, FR-6, FR-7 | verified | `3a478f2` | Desktop header touch landed in `src/components/Header.tsx` (plan path did not exist); aria-only change |
| 2: Contrast R1–R7 to AA | FR-3 | verified | `3b337af` | Filled-orange token split for white-on-orange (single orange cannot satisfy both bounds); TSX class touches recorded |
| 3: Prev/next pagination and closeout | FR-1, FR-4, FR-8 | verified | `a074ee6` | RM-2 dropped to Dropped; RM-5 retires in completion commit; tower stale-run cleanup recorded as tower-gate note |
| R1: Review fixes F1–F5 | review round 1 | verified | `6304b8f` | Link-based pagination with arbitrary-var classes (bare utilities emitted no CSS), dark-token pins for Header/contact, 44px targets; follow-up trivial fix `1a8db28` for F5-residual/F6 |

## Requirements

- [x] `FR-1` — Stale-run cleanup recorded for the tower gate; RM-2 completed (Dropped with reason, evidence: `verification/phase-3.md`)
- [x] `FR-2` — Coverage floor 40/30 with `vite.config.ts` named source of truth; PROGRESS header and template version corrected (evidence: `verification/phase-1.md`)
- [x] `FR-3` — R1–R7 pairs measured ≥4.5:1 normal text in both themes (evidence: `verification/phase-2.md`, `phase-R1.md`)
- [x] `FR-4` — Bounded `hasNext` probe, `total`/`totalPages` removed, prev/next pagination (tests: `convex/__tests__/blog.listPublished.test.ts`, `src/components/ui/__tests__/pagination.test.tsx`)
- [x] `FR-5` — `.animate-fade-in` defined from existing keyframes (evidence: `verification/phase-1.md`)
- [x] `FR-6` — Desktop header `aria-current` parity (test: `src/components/layout/__tests__/mobile-nav.test.tsx`)
- [x] `FR-7` — Three stale branches deleted local+remote; `backup/local-main-before-reconcile` intact (evidence: `verification/phase-1.md`)
- [x] `FR-8` — Full verification incl. build; PR closes #3/#6/#13/#14/#15 on merge
- [x] `NFR-1` — No new dependencies; surgical diffs only
- [x] `NFR-2` — Contrast claims backed by recomputed WCAG ratios
- [x] `NFR-3` — `listPublished` internal break updated in all consumers same-phase
- [x] `AC-1`–`AC-8` — Covered per phase evidence and `verification/integrated.md`

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| unit | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | pass (61 files / 289 tests; 21 pre-existing lint warnings unchanged) | `conductor/archive/20261210-burn-down-tech-debt-issues/verification/integrated.md` |
| build | `pnpm build` | pass | same |
| coverage | `pnpm test:coverage` | pass (lines 47.15 / functions 34.45 vs 40/30 floor) | same |

## Review

- **Verdict:** `PASS WITH FINDINGS`
- **Rounds:** 2
- **Fixed:** 6 findings (F1–F6; round-1 BLOCK resolved via Phase R1 + trivial fix)
- **Accepted/deferred:** 0 (see `review.md`)

## Deviations and risks

- Overall orange split into a dark-surface text token and a filled-surface
  token: one orange cannot be ≥4.5:1 both on the dark surface and under
  white text (contradictory luminance bounds), so filled surfaces use the
  darker `#c03d10` instead of darkening the brand orange globally.
- Disabled prev/next render as inert links to the current page
  (`aria-disabled`, `tabIndex={-1}`, prevented click) — Biome a11y rejects
  the alternatives; inertness is click-tested.
- `blog-index-prefetch.test.tsx` mock updated to the new
  `{ posts, hasNext }` shape (forced; no production route change).
- No PR media: this worktree has no `.env`/Convex data, so a screenshot
  would capture an error state; changes are covered by measured-ratio and
  rendered-href test evidence instead.
- Tower stale-run cleanup (gitignored run files pointing at deleted
  branches) executes at the tower completion gate per spec FR-1.

## Follow-ups

- None new. This PR closes #3, #6, #13, #14, #15 on merge.

## Rollback

```bash
# Squash commit (configured merge method)
git revert --no-edit <squash-commit>
```

Deleted branches remain recoverable from reflogs/remote history;
`backup/local-main-before-reconcile` was intentionally retained. No data
migrations involved.

## Summary

Decouples the e2e suite from production Convex (issue #48): Playwright now
defaults `VITE_CONVEX_URL` to a dummy unreachable URL, and every public
loader/home section degrades to its empty state — promptly — when the
backend is unreachable, instead of rejecting to the route error fallback or
suspending forever. The missing-`VITE_CONVEX_URL` import-time throw is
preserved.

## Track

- **ID:** `20261214-fix-e2e-prod-convex-coupling`
- **Type:** bug
- **Spec:** [`conductor/archive/20261214-fix-e2e-prod-convex-coupling/spec.md`](conductor/archive/20261214-fix-e2e-prod-convex-coupling/spec.md)
- **Plan:** [`conductor/archive/20261214-fix-e2e-prod-convex-coupling/plan.md`](conductor/archive/20261214-fix-e2e-prod-convex-coupling/plan.md)
- **Review:** [`conductor/archive/20261214-fix-e2e-prod-convex-coupling/review.md`](conductor/archive/20261214-fix-e2e-prod-convex-coupling/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Degradation helper + public loaders | `degradeQuery` helper; 7 loaders resolve fallbacks | verified | `205d631` | Slug loaders distinguish unreachable from genuine null (404) |
| 2: Home sections | Suspense queries render empty states on rejection | verified | `6b6713d` | New per-section `HomeSectionErrorBoundary` |
| 3: Playwright dummy default + docs | Dummy unreachable default; missing-env evidence; docs synced | verified (after 2 reworks) | `4317335` | Rework: `retry:false` + bounded 2000ms wait (disconnected client promises never settle); about hydration carry |
| R1: Review fixes | F1–F6 from round-1 BLOCK | verified | `58eb064` | Hydration carry for all loaders, bounded home loader, boundary reset/recovery, slug cache fix, TagCloud seeding |

## Requirements

- [x] `FR-1` — Shared degradation helper resolves fallback on query error
- [x] `FR-2` — Seven public loaders degrade to empty states (fixed null → 404 only on genuine null)
- [x] `FR-3` — Home sections render empty states; shell/hero intact on rejection and never-settle
- [x] `FR-4` — Playwright defaults to dummy unreachable URL; env override honored
- [x] `FR-5` — Missing-env import-time throw preserved (test: `src/lib/convex/__tests__/client.test.ts`)
- [x] `NFR-1` — E2E runs with no import throw and no production calls
- [x] `NFR-2` — Happy path unchanged; live data wins over seeded fallbacks
- [x] `NFR-3` — Coverage floor unchanged (59 lines / 47 functions)
- [x] `AC-1` — `pnpm test:e2e` passes with `VITE_CONVEX_URL` unset (6/6)
- [x] `AC-3` — Home degradation tests pass
- [x] `AC-4` — Missing-env test passes
- [x] `AC-5` — Full gate chain green

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| Static | `pnpm type-check && pnpm lint && pnpm format:check` | pass | `conductor/archive/20261214-fix-e2e-prod-convex-coupling/verification/integrated.md` |
| Unit | `pnpm test` | pass — 82 files / 712 tests | same |
| Build + browser | `pnpm test:e2e` | pass — 6/6 specs (dummy backend) | same; per-phase evidence in `verification/phase-*.md` |

## Review

- **Verdict:** `PASS WITH FINDINGS`
- **Rounds:** 2
- **Fixed:** 7 findings (F1–F6 in R1; N1 comment accuracy by primary)
- **Accepted/deferred:** 1 (N2 subscription churn → issue #50; see `review.md`)

## Deviations and risks

- `degradeQuery` forces `retry: false` and races a bounded 2000ms wait:
  required because the disconnected `ConvexReactClient.query` promise never
  settles; without it degradation misses the 5s e2e budget. Happy path
  unchanged when queries settle promptly.
- SSR hydration carry via loader data → `initialData` (about pattern,
  extended to all loaders in R1) instead of global query dehydration:
  smallest bounded remedy; live subscription data still replaces fallbacks.
- Home loader awaits the bounded parallel queries, so on the degraded path
  the hero waits behind the router pending spinner up to ~2s (documented in
  code, review N1).
- New `src/lib/convex/__tests__/client.test.ts` proves the missing-env
  throw; `client.ts` itself untouched.
- Spec text citing coverage floor 55/42 is stale; actual floor in
  `vite.config.ts` is 59/47, unchanged.

## Follow-ups

- #50 — Stabilize `useHomeSectionRecoveryKey` subscription (Low; loop-safe design required)

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No data migrations; reverting restores the production-URL e2e default and
rejecting loaders. The missing-env throw was never removed.

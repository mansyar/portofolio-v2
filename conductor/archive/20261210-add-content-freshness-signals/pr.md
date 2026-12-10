## Summary

Adds passive content-freshness signals to the admin dashboard: `updatedAt` is maintained on content-edit mutations (with legacy fallback), a single pure shared module computes staleness (projects/resume 90d, posts 180d), an admin-gated query returns per-type counts plus a bounded oldest-first stale queue, and the dashboard + admin lists surface it (queue section with edit links, text-carried stale/fresh badges). No public UI, notifications, or new dependencies.

## Track

- **ID:** `20261210-add-content-freshness-signals`
- **Type:** `feature`
- **Spec:** [`conductor/archive/20261210-add-content-freshness-signals/spec.md`](conductor/archive/20261210-add-content-freshness-signals/spec.md)
- **Plan:** [`conductor/archive/20261210-add-content-freshness-signals/plan.md`](conductor/archive/20261210-add-content-freshness-signals/plan.md)
- **Review:** [`conductor/archive/20261210-add-content-freshness-signals/review.md`](conductor/archive/20261210-add-content-freshness-signals/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Freshness timestamps and query | `updatedAt` maintenance, pure freshness lib, admin-gated summary query | verified | `df6bed4` | Used existing `requireAdmin` helper; bulk toggles deliberately do not bump `updatedAt` per FR-1 |
| 2: Dashboard queue and list badges | FreshnessBadge, dashboard queue, list badges, UI tests | verified | `a079652` | Badge takes item timestamps + kind; admin list queries already return full docs |

## Requirements

- [x] `FR-1` — `updatedAt` maintained on create/content-edit (incl. agent content-API, fixed in review R1); legacy fallback chain (test: `convex/__tests__/dashboard.freshness.test.ts`, `convex/__tests__/contentApi.update.test.ts`)
- [x] `FR-2` — thresholds 90d/90d/180d in one pure shared module; admin-gated bounded oldest-first queue (test: `convex/__tests__/dashboard.freshness.test.ts`)
- [x] `FR-3` — dashboard queue with per-type summary, rows (title/type/age/date/edit link), all-fresh empty state, loading skeleton (test: `src/routes/__tests__/admin-dashboard.test.tsx`)
- [x] `FR-4` — text-carried stale/fresh badges in admin project/blog lists (`FreshnessBadge`)
- [x] `FR-5` — visible/published only; absent resume reported absent; future timestamps clamp (test)
- [x] `FR-6` — backend + UI tests per phase evidence
- [x] `NFR-1` — no public surface changes
- [x] `NFR-2` — single pure module, no duplicated thresholds
- [x] `NFR-3` — no new dependencies; verification via existing fixtures/mocks
- [x] `AC-1`–`AC-6` — see `verification/phase-1.md`, `phase-2.md`, `verification/integrated.md`

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261210-add-content-freshness-signals/verification/integrated.md` |
| lint | `pnpm lint` | pass (0 errors) | same |
| format | `pnpm format:check` | pass | same |
| unit | `pnpm test` | pass (310/310) | same |
| coverage | `pnpm test:coverage` | pass (lines 50.54% ≥ 40, functions 36.47% ≥ 30) | same |
| build | `pnpm build` | pass | same |

## Review

- **Verdict:** `PASS`
- **Rounds:** 1
- **Fixed:** 2 findings (F1 content-API `updatedAt`, F2 queue date format — trivial-fix fast path, `verification/phase-R1.md`)
- **Accepted/deferred:** 0 (strict mode)

## Deviations and risks

- Publish-state toggles do not bump `updatedAt` (FR-1 enumeration); listed in spec edge cases.
- No backfill: pre-existing rows use `publishedAt`/`_creationTime` fallback until next content edit.
- PR media skipped: the freshness surfaces are behind admin auth, so no credential-free capture was possible in the autonomous run; UI behavior is pinned by component tests instead.

## Follow-ups

- none

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No data migration to roll back: `updatedAt` is optional and additive; reverting leaves the field dormant in documents.

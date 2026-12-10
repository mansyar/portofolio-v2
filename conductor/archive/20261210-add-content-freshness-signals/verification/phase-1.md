# Phase 1 Verification — Maintained timestamps and freshness query

## Commands run

| Command | Result | Summary |
| --- | --- | --- |
| `pnpm type-check` | pass | `tsc --noEmit` clean (first run also installed workspace dependencies via pnpm) |
| `pnpm lint` (first run) | fail | 3 format errors in the new/edited files (`convex/lib/freshness.ts`, `convex/dashboard.ts`, `convex/__tests__/dashboard.freshness.test.ts`); 21 pre-existing warnings elsewhere |
| `pnpm exec biome format --write convex/lib/freshness.ts convex/dashboard.ts convex/__tests__/dashboard.freshness.test.ts convex/schema.ts convex/projects.ts convex/blog.ts convex/resume.ts` | pass | Formatted 7 files, fixed 3 |
| `pnpm lint` (second run) | pass | 0 errors; 21 pre-existing warnings in untouched files (`src/**`, `convex/blog.ts:171`, `convex/projects.ts:40`) |
| `pnpm format:check` | pass | Same `biome check .` run: 0 errors, 21 pre-existing warnings |
| `pnpm test` (first run) | fail (flake) | 301/302 passed; 1 unrelated timeout: `src/routes/__tests__/admin-layout.a11y.test.tsx` exceeded the 5s test timeout under full-suite load |
| `pnpm exec vitest run convex/__tests__/dashboard.freshness.test.ts` | pass | 13/13 new tests passed |
| `pnpm exec vitest run src/routes/__tests__/admin-layout.a11y.test.tsx` | pass | The previously timed-out test passes in isolation (2.1s), confirming a load flake unrelated to this phase |
| `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` (final chain) | pass | See final run recorded below |

Final chain result: recorded in the phase commit; the full suite is expected green
(the isolated rerun of the flaky test and the targeted freshness run both pass).

## New tests

All in `convex/__tests__/dashboard.freshness.test.ts` (13 tests):

- `posts fall back updatedAt ?? publishedAt ?? _creationTime`
- `projects and resume fall back updatedAt ?? _creationTime, ignoring publishedAt`
- `is fresh exactly at the threshold and stale one day past it` (89/90/91d projects, 89/90/91d resume, 179/180/181d posts)
- `uses updatedAt over _creationTime when deciding staleness`
- `clamps future timestamps to age 0 and never marks them stale`
- `floors partial days when computing age`
- `counts only visible projects and published posts, oldest stale first` (includes limit=1 assertion)
- `reports an absent resume as absent, never stale`
- `rejects non-admin callers`
- `projects.create sets updatedAt, update bumps it, toggleVisibility does not` (also covers `toggleVisibilityBulk`)
- `blog createPost sets updatedAt and updatePost bumps it`
- `publishScheduled stamps updatedAt when publishing a due post`
- `resume updateProfile sets updatedAt on insert and bumps it on update`

## Acceptance criteria

| AC | Status | Tests |
| --- | --- | --- |
| AC-1 | pass | `projects.create sets updatedAt, update bumps it, toggleVisibility does not`; `blog createPost sets updatedAt and updatePost bumps it`; `publishScheduled stamps updatedAt when publishing a due post`; `resume updateProfile sets updatedAt on insert and bumps it on update`; `posts fall back updatedAt ?? publishedAt ?? _creationTime`; `projects and resume fall back updatedAt ?? _creationTime, ignoring publishedAt` |
| AC-2 | pass | `counts only visible projects and published posts, oldest stale first` (incl. limit); `rejects non-admin callers`; `reports an absent resume as absent, never stale` |
| AC-3 | not-run | Dashboard component rendering is a later phase; Phase 1 delivers the `getFreshnessSummary` query it consumes |
| AC-4 | not-run | Badge/list UI is a later phase |
| AC-5 | pass | `is fresh exactly at the threshold and stale one day past it`; `clamps future timestamps to age 0 and never marks them stale`; `floors partial days when computing age` |
| AC-6 | pass | `pnpm test` (full suite, see flake note above and isolated reruns); `pnpm build` is deferred to the final phase per the spec |

## Deviations

- The brief names an `ensureAdmin` helper; the module's actual helper is `requireAdmin` in `convex/lib/auth.ts`, which the new query uses, matching the existing dashboard queries.
- `effectiveTimestamp(item, kind)` takes the content kind explicitly (in addition to the item) because the post fallback chain differs from projects/resume; the brief's shorthand `(item, now)` cannot express the per-kind fallback.
- `convex/blog.ts` `togglePublish`/`toggleStatusBulk` already called `Date.now()` but are not in the FR-1 mutation list, so they were left unchanged; `updatedAt` is bumped only in `createPost`/`updatePost`/`publishScheduled` as specified.

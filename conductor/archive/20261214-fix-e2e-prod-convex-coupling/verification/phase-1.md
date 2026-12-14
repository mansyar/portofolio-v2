# Phase 1 Verification — Degradation helper + public loaders

- Track: 20261214-fix-e2e-prod-convex-coupling — Decouple e2e tests from production Convex
- Phase: 1 — Degradation helper + public loaders
- Date: 2026-12-14
- Branch: `fix/20261214-fix-e2e-prod-convex-coupling`
- Base commit: `1bbc690`
- Head commit: `0c695ed2c6c6c81d8c017c672c6cc995032651c0` (`fix(convex): degrade public loaders to fallback data when queries reject`)
- Result: **verified**

## Summary

All seven public awaited loaders (`about`, `blog.index`, `blog.$slug`,
`projects.index`, `projects.$slug`, `skills`, `uses`) now resolve with
fallback data when their Convex queries reject, via the shared
`degradeQuery` helper in `src/lib/convex/degrade-query.ts`. The helper wraps
`ensureQueryData`: on success it returns the real data flagged
`degraded: false` (happy path unchanged, NFR-2); on rejection it seeds the
query cache with the fallback under the query's key and resolves flagged
`degraded: true`, so components reading the same key with
`useSuspenseQuery` render their empty state instead of refetching into the
route error boundary. Degradation is per query (the `about` loader degrades
each of its three queries independently). Fallbacks: profile `null`,
experience/education/skills/projects/uses `[]`, blog listing
`{ posts: [], hasNext: false, totalMatches: 0 }`, slug records `null`.

Slug loaders throw `notFound()` only when a successful query returns `null`;
a degraded load resolves and the component renders a minimal visible empty
state ("Post unavailable" / "Project unavailable" with a back link) instead
of the previous blank `return null`. `src/lib/convex/client.ts` (missing-env
import-time throw) and all admin/Convex backend code are untouched.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| Unit (targeted, pre-verification) | `pnpm test src/routes/__tests__/loader-degradation.test.tsx` | 0 | 1 file, 13 tests passed (helper success/failure, all seven loaders resolve degraded, both slug genuine-404 paths, both slug empty-state renders) |
| Type-check | `pnpm type-check` | 0 | `tsc --noEmit` clean — helper generics typecheck against real `convexQuery` return types with no `any`/casts in the helper |
| Lint | `pnpm lint` | 0 | Biome: 0 errors, 21 pre-existing warnings (unchanged set; the `noArrayIndexKey` warning in `projects.$slug.tsx` predates this phase) |
| Format check | `pnpm format:check` | 0 | Biome check clean apart from the same pre-existing warnings |
| Test (full) | `pnpm test` | 0 | 80 test files, 692 tests passed |
| Verification (exact chain) | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 0 | All four layers green in one synchronous run |

Setup note: this worktree had no `node_modules`; `pnpm install
--frozen-lockfile` was run first (workflow fallback ladder). No lockfile or
generated-file changes resulted.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-1 | Shared helper wraps Convex prefetch/ensure calls so query failures resolve to a fallback instead of throwing | `src/lib/convex/degrade-query.ts`; helper unit tests in `src/routes/__tests__/loader-degradation.test.tsx` (success returns real data `degraded: false`; rejection resolves fallback `degraded: true` and seeds the cache) | done |
| FR-2 | All seven public awaited loaders resolve without data when Convex is unreachable, and their components render empty states | All seven route loaders migrated to `degradeQuery`; loader tests with a rejecting QueryClient assert each loader resolves and seeds its fallback (`null` profile/slugs, `[]` lists, empty blog listing); slug components render visible empty states (rendered in tests); list components already had empty states that now receive data from cache | done |
| AC-2 | Unit tests show each public loader resolves (does not reject) when its query rejects | `src/routes/__tests__/loader-degradation.test.tsx`: `about`, `blog.index`, `blog.$slug`, `projects.index`, `projects.$slug`, `skills`, `uses` each `await expect(loader(...)).resolves.toBeUndefined()` under a rejecting client, plus genuine-`null` slug loaders still reject with `notFound` | done |
| AC-5 | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` green; coverage floor held | Exact chain exit 0 (see Commands). Coverage floor in `vite.config.ts` unchanged at 59 lines / 47 functions (not lowered); the exact verification command does not collect coverage, so no coverage number is claimed | done |

## Evidence paths

- `src/lib/convex/degrade-query.ts` (new)
- `src/routes/__tests__/loader-degradation.test.tsx` (new, 13 tests)
- `src/routes/about.tsx`, `src/routes/blog.index.tsx`, `src/routes/blog.$slug.tsx`,
  `src/routes/projects.index.tsx`, `src/routes/projects.$slug.tsx`,
  `src/routes/skills.tsx`, `src/routes/uses.tsx` (migrated loaders; slug empty states)
- This report: `conductor/tracks/20261214-fix-e2e-prod-convex-coupling/verification/phase-1.md`

## Deviations

None. All changed files are within the phase `Touches` list; no product or
design decision was required (slug empty-state copy reuses each page's
existing container/back-link styling).

## Notes

- The helper takes the `convexQuery` options object plus a typed fallback
  (`UseQueryOptions<TData, Error, TData, TQueryKey>`); loaders still call
  `ensureQueryData` exactly once on the happy path (the pre-existing
  `blog-index-prefetch.test.tsx` spy assertions pass unchanged).
- The `degraded` flag exists so slug loaders can tell "backend unreachable"
  (render empty state) from "backend says no such record" (genuine 404) when
  both produce `null` data.
- Non-loader suspense queries on these pages (e.g. `TagCloud`,
  `RelatedPosts`) are outside Phase 1 scope/touches; they suspend behind
  their existing skeletons while their queries are pending.
- Phase 2 (home sections) and Phase 3 (Playwright dummy URL + missing-env
  evidence) are not started.

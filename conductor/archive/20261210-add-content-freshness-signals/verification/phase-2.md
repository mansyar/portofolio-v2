# Phase 2 Verification — Dashboard queue and list badges

## Commands run

| Command | Result | Summary |
| --- | --- | --- |
| `pnpm exec vitest run src/routes/__tests__/admin-dashboard.test.tsx` | pass | 10/10 tests in the targeted file (3 pre-existing + 7 new) |
| `pnpm type-check` (first run) | fail | `src/routes/admin/index.tsx`: `useQuery(getFreshnessSummary)` expected 2 arguments; fixed by passing `{}` |
| `pnpm type-check` (second run) | pass | `tsc --noEmit` clean |
| `pnpm lint` (first run) | fail | 3 errors in new code (`aria-label` on unsupported elements in `FreshnessBadge.tsx` and the dashboard skeleton, one format error in the test file); 21 pre-existing warnings elsewhere |
| `pnpm exec biome format --write` on the 5 touched source/test files | pass | Formatted 5 files, fixed 1 |
| `pnpm lint` | pass | 0 errors; 21 pre-existing warnings in untouched files (same count as the Phase 1 baseline) |
| `pnpm format:check` | pass | Same `biome check .` run: 0 errors, 21 pre-existing warnings |
| `pnpm test` | pass | 309/309 tests passed (62 files), including the 7 new tests below |
| `pnpm build` | pass | `vite build` (client + SSR + Nitro) completed; pre-existing chunk-size and route-file warnings only |

Every verification command was run in the foreground and waited on, per the phase brief.

## New tests

All in `src/routes/__tests__/admin-dashboard.test.tsx` (7 new tests; the 3 pre-existing dashboard tests are unchanged):

- `renders stale queue rows with type, age, and last-updated date`
- `links stale queue rows to the editor for each type`
- `renders the all-fresh empty state when nothing is stale`
- `reports an absent resume as absent, not stale`
- `shows a loading skeleton while freshness is loading`
- `shows stale and fresh badge text on project rows`
- `shows stale and fresh badge text on blog rows`

## Acceptance criteria

| AC | Criterion | Tests | Status |
| --- | --- | --- | --- |
| AC-1 | Mutation tests for `updatedAt` maintenance and fallback chain | Phase 1 | pass (Phase 1) |
| AC-2 | Freshness query counts, filtering, ordering, limit, admin gate | Phase 1 | pass (Phase 1) |
| AC-3 | Dashboard stale rows render with age and edit links; all-fresh empty state renders | `renders stale queue rows with type, age, and last-updated date`; `links stale queue rows to the editor for each type`; `renders the all-fresh empty state when nothing is stale`; `shows a loading skeleton while freshness is loading` | pass |
| AC-4 | Stale and fresh text badges appear on admin project/blog list rows | `shows stale and fresh badge text on project rows` (`Stale · 214d` / `Fresh · 12d`); `shows stale and fresh badge text on blog rows` (`Stale · 214d` via `publishedAt` fallback / `Fresh · 10d`) | pass |
| AC-5 | Threshold boundary unit tests | Phase 1 | pass (Phase 1) |
| AC-6 | Full verification passes including new tests and `pnpm build` | `pnpm type-check`; `pnpm lint`; `pnpm format:check`; `pnpm test` (309/309); `pnpm build` | pass |

## Deviations

- `FreshnessBadge` props (P2.T1 choice, documented per the brief): it accepts the document timestamps (`item: FreshnessTimestamps`), the content `kind`, and an optional `now`, and computes stale/age via the shared `convex/lib/freshness` helpers. The admin list queries (`projects.listAll`, `blog.listAll`) already return full documents including `updatedAt`/`publishedAt`/`_creationTime`, so whole documents pass straight through with no new queries and no backend changes.
- The list-badge tests live in `src/routes/__tests__/admin-dashboard.test.tsx` rather than a separate list test file, because the Phase 2 `Touches` list names only that test file; the `Link` mock there now interpolates `$id` params and forwards `aria-label` so edit-link targets are asserted exactly, without weakening the pre-existing tests.

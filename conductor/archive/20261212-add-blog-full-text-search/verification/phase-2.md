# Phase 2 Verification — Inline search UI on `/blog`

- Track: 20261212-add-blog-full-text-search — Add blog full-text search
- Phase: 2 — Inline search UI on `/blog`
- Date: 2026-12-12
- Branch: feat/20261212-add-blog-full-text-search
- Base commit: 28cb4e45274724e5ff2fbf1b74dc7a2343f7dda3 (Phase 1 verified on 971d10f, plus primary state commit)
- Head commit: 52bc61731bb95dc5039ff79afb90abe7a216f206 (`feat(blog): add inline full-text search to the listing`)
- Result: verified

## Commands

Verification command: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| type-check | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| lint | `pnpm lint` | 0 | `biome check .` — 0 errors; 21 pre-existing warnings and 1 info (biome.json schema version notice) unchanged from baseline |
| format | `pnpm format:check` | 0 | `biome check .` clean |
| test | `pnpm test` | 0 | 64 test files, 358 tests passed |
| build | `pnpm build` | 0 | Vite client/SSR and Nitro production build succeeded (pre-existing route-file and chunk-size warnings only) |

Iteration notes: the new UI tests were written first and failed against the pre-phase code (14 failed, 16 passed in the two touched test files) before implementation. The first targeted run after implementation failed on a wrong relative import for `cn` in `BlogSearchInput` (`../../lib/utils` → `../../../lib/utils`); fixed, targeted files green (35 tests). `pnpm format:check` then flagged one formatting diagnostic in `BlogSearchInput`; `pnpm format` fixed that file only, and the full verification command above ran green synchronously in one pass. The build did not modify `src/routeTree.gen.ts` (search types derive from the route file), so no generated file changed.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-3 | `?q=` in the `/blog` search schema, `loaderDeps`, and loader prefetch; pagination preserves `q` with page/category/tag; changing/clearing query resets page to 1 | `src/routes/blog.index.tsx` (`q` in zod schema, `loaderDeps`, normalized `query` prefetch arg); tests "parses ?q= into the search schema and threads it through loaderDeps", "prefetches a search query on a later page under its own key", "a search query with category and tag" (prefetch states), "preserves q in pagination links alongside category and tag", "debounces typed input and resets to page 1, preserving category and tag", "clears the query immediately, returning to page 1 with filters preserved" (blog-content) | Pass |
| FR-4 | Inline terminal-styled input on `/blog` (no new page/overlay) with a clear control while a query is active; ~300ms debounced URL updates; whitespace-only behaves as no query | `src/components/features/blog/BlogSearchInput.tsx` (`$` prompt, mono input, focus-within ring, `X` clear button, 300ms debounce timer, `replace` navigation); tests "seeds the search input from the active query and shows the clear control", "debounces typed input … resetting the timer per keystroke", "does not navigate for whitespace-only typed input", "shows no count line and the plain empty state for a whitespace-only query" | Pass |
| FR-5 | Existing `BlogCard` grid unchanged; count line shows exact `totalMatches` while `q` active; zero matches render the dashed query-named empty state with clear-search action; existing empty state covers the no-query case | `src/components/features/blog/BlogContent.tsx` (count line from `data.totalMatches`, query-named dashed empty state only when `totalMatches === 0`, plain empty state otherwise); tests "shows the exact-match count line while a query is active" (26), "uses the singular count line for exactly one match", "renders the query-named empty state with a clear-search action on zero matches", "keeps the exact count and Prev (with q) on a beyond-end page under a query" (plain empty state, `totalMatches: 26`) | Pass |
| FR-6 (UI half) | UI tests for `?q=` seeding, debounce + page reset, clear, pagination preservation, count and empty states | Eleven new tests in `src/components/features/blog/__tests__/blog-content.test.tsx`; prefetch states, schema/`loaderDeps` test, and searched-listing render test in `src/routes/__tests__/blog-index-prefetch.test.tsx`; all pre-existing listing/pagination/prefetch tests pass unchanged | Pass |
| AC-5 | `/blog?q=convex&page=2` renders page 2 of matches, next-page link keeps `q`; typing a new query returns to page 1 | Tests "preserves q in pagination links alongside category and tag" (page 2 → next `/blog?page=3&category=devops&tag=react&q=convex`), prefetch state "a search query on a later page" (`{ page: 2, query: "convex" }` key), "debounces typed input and resets to page 1" | Pass |
| AC-6 | Zero matches render the query-named empty state with clear-search; clearing restores the unfiltered listing | Test "renders the query-named empty state with a clear-search action on zero matches" (clear link href `/blog?page=1&category=devops&tag=react`, no `q`), input clear test returning to page 1 with filters preserved | Pass |
| AC-7 (UI half) | Whitespace-only `?q=` behaves exactly as no query (listing, pagination, no count line) | Loader and `BlogContent` both normalize with trim-or-undefined, so keys, count line, and pagination match the no-query case; tests "a whitespace-only search query (no query arg)" (prefetch), "keeps pagination unchanged for a whitespace-only query", "shows no count line and the plain empty state for a whitespace-only query", "does not navigate for whitespace-only typed input" | Pass |
| AC-8 | Full verification green including build; existing listing/pagination tests pass | Full command exit 0 above: type-check, lint (baseline warnings only), format, 358 tests in 64 files, production build | Pass |

## Evidence paths

- `src/routes/blog.index.tsx` — `q` search schema, `loaderDeps`, normalized loader prefetch, `query` passed to the listing
- `src/components/features/blog/BlogSearchInput.tsx` — terminal-styled debounced input with clear control and page-reset navigation
- `src/components/features/blog/BlogContent.tsx` — query threading to `listPublished`, count line, query-named zero-match empty state, `q` passed to `Pagination`
- `src/components/ui/pagination.tsx` — `q` preserved in all prev/next hrefs
- `src/components/features/blog/__tests__/blog-content.test.tsx` — eleven new search/count/empty/pagination/debounce/clear tests
- `src/routes/__tests__/blog-index-prefetch.test.tsx` — `?q=` prefetch states, schema/`loaderDeps` assertions, searched-listing render without skeleton
- `conductor/tracks/20261212-add-blog-full-text-search/verification/phase-2.md` — this report

## Deviations

None. All changed source/test files are within the phase Touches; no new dependencies; no caller outside the blog listing consumes `Pagination`, so its new optional `query` prop affects no other surface. The direct `Pagination` unit test file is outside Touches and was not edited — `q` preservation is pinned through `BlogContent` instead.

## Notes

- Normalization lives at both boundaries and agrees: the route loader maps `q` through trim-or-undefined before prefetching, and `BlogContent` derives the same `queryArg` for `listPublished`, the input seed, and `Pagination`. A whitespace-only `?q=` therefore produces the exact no-query query key, hrefs, and response shape (AC-7), and searched URLs still resolve on first render without the skeleton.
- The count line renders whenever the trimmed query is non-empty and the server returned `totalMatches` — including the zero-match case (`0 results for "…"`) above the query-named empty state, per FR-5's literal wording. A beyond-end page under a query keeps today's plain empty state (matches exist, `totalMatches > 0`) with the exact count line and a `q`-preserving Prev link.
- `BlogSearchInput` keeps local input state synced to the URL query, but preserves in-progress typing whose trimmed form already matches the URL (e.g. the trailing space before a second search word) so the debounce commit cannot glue words together. Clearing cancels the pending debounce and navigates immediately (`replace`, page 1, category/tag preserved, `q` removed from the URL).
- Search commit navigations use `replace: true` so each debounced keystroke burst is one history entry; pagination links remain ordinary links with real hrefs.
- Pre-existing lint warnings (21) and the biome schema-version info are baseline noise, untouched by this phase.

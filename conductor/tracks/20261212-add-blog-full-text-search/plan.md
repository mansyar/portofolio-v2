# Add blog full-text search — Implementation Plan

> **Branch:** `feat/20261212-add-blog-full-text-search`
> **Base:** `main` @ `c1fa97de2c9c7a73383bd69b4a279f3c077df1ba`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Server-side query matching

- **Goal:** `listPublished` matches visible posts by tokenized AND-text
  query and reports an exact `totalMatches` while a query is active.
- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2, AC-3, AC-4, AC-7 (server half)
- **Touches:** `convex/blog.ts`,
  `convex/__tests__/blog.listPublished.test.ts`,
  `conductor/tracks/20261212-add-blog-full-text-search/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** complete

- [x] **P1.T1: Query matching in the published walk** — covers: FR-1, FR-2 — add optional `query` arg to `listPublished`: trim/lowercase/tokenize on whitespace, require every token as a substring of the title+excerpt+content haystack (separator-joined so tokens cannot match across field boundaries), compose with existing category/tag/page and draft/future exclusion, and return exact `totalMatches` whenever the trimmed query is non-empty; no-query path and response behavior unchanged
- [x] **P1.T2: Server matcher tests** — covers: FR-6 (server half) — extend `blog.listPublished.test.ts`: body-only match, multi-token AND across fields, case-insensitivity, excerpt-only match, draft and future-dated exclusion under query, unknown category/tag slug with query returns empty, exact `totalMatches` across pages (including beyond-end page), whitespace-only query equals no query; existing no-query tests pass unchanged

## Phase 2: Inline search UI on `/blog`

- **Goal:** Readers search from the `/blog` listing via a debounced inline
  input bound to `?q=`, with an exact count line and a query-named empty
  state.
- **Depends on:** Phase 1
- **Covers:** FR-3, FR-4, FR-5, AC-5, AC-6, AC-7 (UI half), AC-8
- **Touches:** `src/routes/blog.index.tsx`,
  `src/components/features/blog/BlogContent.tsx`,
  `src/components/features/blog/BlogSearchInput.tsx`,
  `src/components/ui/pagination.tsx`,
  `src/components/features/blog/__tests__/blog-content.test.tsx`,
  `src/routes/__tests__/blog-index-prefetch.test.tsx`,
  `conductor/tracks/20261212-add-blog-full-text-search/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** complete

- [x] **P2.T1: `?q=` plumbing and search input** — covers: FR-3, FR-4 — add `q` to the `/blog` search schema, `loaderDeps`, and loader prefetch (query arg threaded to `listPublished`); preserve `q` in `Pagination` links; add terminal-styled `BlogSearchInput` with ~300ms debounce, clear control while active, page reset to 1 on change/clear, category/tag preserved
- [x] **P2.T2: Count/empty states, UI tests, final verification** — covers: FR-5, FR-6 (UI half) — render the exact-match count line while `q` is active and the query-named empty state with clear-search action on zero matches (existing empty state otherwise); extend `blog-content.test.tsx` and the index prefetch test for `?q=` seeding, debounce/page-reset, clear, pagination preservation, count/empty states; run the full Phase 2 Verification including build and record results in phase evidence

## Phase R1: Review Fixes

- **Goal:** Resolve review findings F1–F4 from `review.md` round 1.
- **Depends on:** Phase 2
- **Covers:** F1, F2, F3, F4
- **Touches:** `src/components/features/blog/BlogSearchInput.tsx`,
  `src/components/features/blog/__tests__/blog-content.test.tsx`,
  `convex/__tests__/blog.listPublished.test.ts`,
  `conductor/tracks/20261212-add-blog-full-text-search/verification/phase-R1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** complete

- [x] **R1.T1: 44px clear target + visible label** — covers: F1, F2 — clear button `size-11` (negative margin to keep the row compact allowed) with a size class assertion; visible `input-label`-pattern label associated via `htmlFor`/`id`, placeholder demoted to hint, visibility asserted in tests
- [x] **R1.T2: Debounce reads latest props at fire time** — covers: F3 — refs updated each render so the pending timer navigates with current category/tag/query; test re-renders with changed category/tag while a debounce is pending and asserts the eventual navigate carries the new filters
- [x] **R1.T3: NFR-2/NFR-3 negative tests** — covers: F4 — convex tests: tag-name-only token does not match; very long token returns `{posts: [], hasNext: false, totalMatches: 0}`

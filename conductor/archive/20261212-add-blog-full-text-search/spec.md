# Add blog full-text search — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Add full-text search to the blog listing: a server-side `query` argument on
the existing `listPublished` query plus an inline, terminal-styled search
input on `/blog` driven by a shareable `?q=` URL parameter. Promoted from
roadmap RM-6 (feature, medium).

## Problem / Motivation

The blog listing can filter by category/tag and page, but not by text. With
the corpus past ~10 posts, finding a specific post ("the Convex deploy one")
means paging through everything. The roadmap item says *full-text* search,
so body matches must count, not just titles — a post whose title never
mentions the term should still surface when its content does.

## Goals & Success Metrics

- **Goal:** A reader can type a term (or several) on `/blog` and see every
  visible published post whose title, excerpt, or body matches, with an
  exact result count.
- **Metric:** Tests pin AND-token semantics, visibility rules under query,
  exact `totalMatches` across pages, and `?q=` URL behavior including
  pagination preservation.

## Scope

### In Scope

- Optional `query` argument on `convex/blog.ts` `listPublished` with
  tokenized AND matching over title+excerpt+content, composed with the
  existing category/tag/page filters and visibility rules.
- Exact `totalMatches` in the response whenever a query is active.
- `?q=` in the `/blog` route search schema, loader dependencies, and
  loader prefetch; pagination preserves `q`.
- Inline debounced search input with clear control, result-count line,
  and a query-named empty state with a clear-search action.

### Out of Scope

- Snippet highlighting around body matches; relevance ranking (results
  keep the existing newest-first order).
- Convex `searchIndex` (deliberately avoided: single-field indexes plus a
  schema change, and the self-hosted backend's feature support is
  unverified while the deploy CLI pin is in place).
- Global/header search overlay (that is RM-8 Cmd+K territory).
- Searching drafts, future-dated posts, projects, or tag names (tag
  filtering already exists separately).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Server matching: `listPublished` accepts optional `query`. The query is trimmed, lowercased, and split on whitespace into tokens; a visible post matches iff **every** token is a substring of the post's title+excerpt+content haystack (case-insensitive). Matching composes with category/tag/page; draft and future-dated exclusion is unchanged; an unknown category/tag slug still returns empty | must |
| FR-2 | Result count: when the trimmed query is non-empty, the response includes `totalMatches` — the exact count of all matching visible posts across all pages. With no query or a whitespace-only query, response behavior is unchanged from today | must |
| FR-3 | URL integration: `?q=` is part of the `/blog` search schema, `loaderDeps`, and loader prefetch for `listPublished`. Pagination links preserve `q` alongside `page`/`category`/`tag`. Changing or clearing the query resets `page` to 1 | must |
| FR-4 | Search input: an inline terminal-styled input on `/blog` (no new page or overlay) with a clear control visible while a query is active; typing updates the URL debounced (~300ms); whitespace-only input behaves as no query | must |
| FR-5 | Results presentation: the existing `BlogCard` grid renders matches unchanged; while `q` is active a count line shows the exact total; zero matches render the dashed empty state naming the query with a clear-search action. The existing empty state covers the no-query case | must |
| FR-6 | Tests: convex-level tests (AND-tokens across title/body, case-insensitivity, excerpt-only match, draft/future exclusion under query, unknown slug + query = empty, exact `totalMatches` across pages, no-query regression) and UI tests (`?q=` seeding, debounce + page reset, clear, pagination preserves `q`, count and empty states) | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No schema or index change; no new dependencies |
| NFR-2 | Tag names are excluded from the match haystack in v1 (tag filtering exists separately) |
| NFR-3 | Malformed or very long queries degrade to zero (or partial-token) matches, never errors, preserving the existing paging contract |
| NFR-4 | `hasNext` correctness under an active query follows the same page-window rule as today |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | A query term appearing only in a post's body matches that post | FR-1 |
| AC-2 | Multi-token queries require every token (case-insensitive): `CONVEX deploy` matches only posts containing both tokens somewhere in title/excerpt/content | FR-1 |
| AC-3 | Draft and future-dated published posts never match, even on an exact title query | FR-1 |
| AC-4 | `totalMatches` is exact across pages: page 2 of results still reports the full match count | FR-2 |
| AC-5 | `/blog?q=convex&page=2` renders page 2 of matches and its next-page link keeps `q`; typing a new query returns to page 1 | FR-3 |
| AC-6 | Zero matches render the query-named empty state with a clear-search action; clearing restores the unfiltered listing | FR-4, FR-5 |
| AC-7 | Whitespace-only `?q=` behaves exactly as no query (listing, pagination, no count line) | FR-1, FR-3 |
| AC-8 | Full verification green including build; existing listing/pagination tests pass | FR-6 |

## Edge Cases

- Query with repeated tokens (`convex convex`) behaves as the single-token match (AND over the same haystack; duplicates are harmless).
- A token spanning field boundaries only matches if it appears within one field's text; the haystack join must not create false cross-field substring matches (join with a separator that cannot appear inside a token).
- Beyond-end pages under a query keep today's behavior: empty grid, Prev available, count line still shows the exact total.
- Clearing the input removes `q` from the URL entirely (not `?q=`) and returns to page 1 with category/tag preserved.
- SSR/first paint: the route loader prefetches with the same `query` arg the component reads, so there is no skeleton flash for searched URLs (mirrors the existing category/tag pattern).

## Dependencies

- **Tracks:** none (roadmap RM-6 has no `depends_on`). Runs in parallel
  with `20261212-add-contextual-speech-lines` (RM-13) under the control
  tower; file surfaces are disjoint.
- **External:** none.

## Open Questions & Assumptions

- **Assumption (owner-approved design):** server-side matching inside the existing `listPublished` walk beats a Convex `searchIndex` and client filtering for this corpus size and the backend-pin situation; revisit if the corpus reaches hundreds of posts.
- **Assumption:** newest-first ordering (not relevance) is the right default for a personal blog.
- **Assumption:** the ~300ms debounce and `$`-prompt terminal styling fit the existing theme; both are local constants, tunable later.

## References

- Roadmap RM-6 (`conductor/roadmap.md`)
- `convex/blog.ts` (`listPublished` walk, visibility rules)
- `src/routes/blog.index.tsx` (search schema + loader pattern)
- `src/components/features/blog/BlogContent.tsx` (listing grid + empty state)

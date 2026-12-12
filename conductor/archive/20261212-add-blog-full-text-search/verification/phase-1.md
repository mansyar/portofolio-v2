# Phase 1 Verification — Server-side query matching

- Track: 20261212-add-blog-full-text-search — Add blog full-text search
- Phase: 1 — Server-side query matching
- Date: 2026-12-12
- Branch: feat/20261212-add-blog-full-text-search
- Base commit: 8e9aa7be1ee7e24b516194500f7e7b04d16fa44a (phase base per brief; phase-start HEAD cb0ef9cc65e07748c2c788f83c05d6f8e43f66c9)
- Head commits: aceb679a4f3e12ec3e0b62259220f5ba0a4080ce (tests), f271b8b4114b7f5f73eeece6284978f4649bfe17 (implementation)
- Result: verified

## Commands

Verification command: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| type-check | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| lint | `pnpm lint` | 0 | `biome check .` — 0 errors; 21 pre-existing warnings and 1 info (biome.json schema version notice) unchanged from baseline |
| format | `pnpm format:check` | 0 | `biome check .` clean |
| test | `pnpm test` | 0 | 64 test files, 341 tests passed |
| build | `pnpm build` | 0 | Vite client/SSR and Nitro production build succeeded |

Iteration notes: the first full run failed type-check because Convex inferred a union return type without `totalMatches` on the no-query branch; fixed by annotating the handler return type (`totalMatches?: number`). The second run failed lint on one formatting diagnostic in the new test file; fixed and re-ran to green. Before implementation, the nine new matcher tests failed with the expected validator error (`Unexpected field query`) while the nine existing tests passed (red-first).

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-1 | Optional `query` arg; trimmed/lowercased/whitespace-tokenized; every token must be a substring of the title+excerpt+content haystack | `convex/blog.ts` `listPublished`; tests "matches a token that appears only in the body/content", "matches tokens found only in the excerpt", "requires every token, case-insensitively, across fields" | Pass |
| FR-2 | Exact `totalMatches` returned whenever the trimmed query is non-empty, across all pages | `convex/blog.ts` (`totalMatches: seen` after full walk under query); test "returns the exact totalMatches across pages under a query" including beyond-end page | Pass |
| AC-1 | Body-only match finds the post | Test "matches a token that appears only in the body/content" | Pass |
| AC-2 | Multi-token AND, case-insensitive, tokens may live in different fields | Test "requires every token, case-insensitively, across fields" (`CONVEX deploy`); cross-field split token does not match (newline-joined haystack) | Pass |
| AC-3 | Draft and future-dated posts excluded under query | Test "excludes drafts and future-dated posts under a query" | Pass |
| AC-4 | Exact `totalMatches` across pages, including beyond-end page | Test "returns the exact totalMatches across pages under a query" | Pass |
| AC-7 (server half) | Whitespace-only query equals no query (same posts, same shape, no `totalMatches`) | Test "treats a whitespace-only or empty query exactly like no query" | Pass |
| FR-6 (server half) | Matcher tests cover body-only, multi-token AND, case-insensitivity, excerpt-only, draft/future exclusion, unknown slug with query, exact totals, whitespace-only | Nine new tests in `convex/__tests__/blog.listPublished.test.ts`; existing no-query tests pass unchanged | Pass |
| — | Unknown category/tag slug with query returns empty (with `totalMatches: 0`) | Test "returns empty with totalMatches 0 for an unknown slug under a query"; query composes with category/tag filters (dedicated test) | Pass |

## Evidence paths

- `convex/blog.ts` — `listPublished` query matching and `totalMatches`
- `convex/__tests__/blog.listPublished.test.ts` — nine new matcher tests plus fixture/seed extension
- `conductor/tracks/20261212-add-blog-full-text-search/verification/phase-1.md` — this report

## Deviations

None. No files outside the phase Touches were changed; no schema/index change; no new dependencies; tag names are not part of the haystack.

## Notes

- Haystack is `${title}\n${excerpt ?? ""}\n${content}` lowercased; newline cannot appear inside a whitespace-split token, so no token can match across field boundaries.
- While a query is active the walk runs to the end of the published set (no early probe stop) so `totalMatches` is exact; `hasNext` still follows the existing page-window rule (`seen` past `start + pageSize`). The no-query path and response shape are unchanged: bounded `pageSize + 1` probe, no `totalMatches` property.
- Handler return type is annotated with optional `totalMatches` so the inferred Convex client type exposes it without breaking the no-query shape.
- Pre-existing lint warnings (21) and the biome schema-version info are baseline noise, untouched by this phase.

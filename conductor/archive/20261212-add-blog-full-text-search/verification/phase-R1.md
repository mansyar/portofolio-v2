# Phase R1 Verification — Review fixes (F1–F4)

- Track: 20261212-add-blog-full-text-search — Add blog full-text search
- Phase: R1 — Review fixes for round 1 findings F1–F4 (`review.md`)
- Date: 2026-12-12
- Branch: feat/20261212-add-blog-full-text-search
- Base commit: 581508f (review fixes phase appended by conductor-review)
- Head commit (code): 4e6547dae0142e5a0ed39cb1cc5d55964d6231a9 (`fix(blog): resolve review findings F1-F4 in search input`)
- Result: verified

## Commands

Verification command: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` — exit 0.

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| type-check | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| lint | `pnpm lint` | 0 | `biome check .` — 0 errors; 21 pre-existing warnings and 1 info (biome.json schema version notice) unchanged from baseline; warnings count did not increase |
| format | `pnpm format:check` | 0 | `biome check .` clean |
| test | `pnpm test` | 0 | 64 test files, 363 tests passed (baseline 358 — see delta below) |
| build | `pnpm build` | 0 | Vite client/SSR and Nitro production build succeeded (pre-existing route-file and chunk-size warnings only) |

Test-count delta: 358 → 363 tests (+5), 64 files unchanged. New tests: 3 UI tests in `src/components/features/blog/__tests__/blog-content.test.tsx` (18 → 21 in that file) and 2 convex tests in `convex/__tests__/blog.listPublished.test.ts` (18 → 20 in that file). Targeted pre-commit run of the two touched files: 41 passed.

Pre-fix proof: with only `BlogSearchInput.tsx` stashed back to its pre-fix state, the three new UI tests fail (label still `sr-only`, clear button still `size-8`, mid-debounce navigation still carrying the stale `devops`/`react` filters) while all 18 pre-existing `blog-content` tests pass — each new test pins its finding. The stash was popped cleanly.

## Findings resolved

| ID | Finding | Fix | Test | Status |
| --- | --- | --- | --- | --- |
| F1 | Clear button is `size-8` (32px), below the 44px touch-target minimum | `size-11` (44px) with `-my-1.5 -mr-2` so the hit area is truly 44×44 while the row stays compact | "gives the clear button a 44px touch target" asserts `size-11` and not `size-8` | Resolved |
| F2 | Search label is `sr-only`; placeholder is the only visible cue | Visible `input-label` label above the wrapper (outer wrapper is now `flex flex-col gap-2`, mirroring `input-container`), keeping `htmlFor`/`id`; `../../ui/input.css` imported so the class is styled on `/blog` (the `ui/input` primitive is not otherwise loaded there); placeholder kept as a hint only | "renders a visible label for the search input, with the placeholder as a hint only" asserts not `sr-only`, has `input-label`, is visible, `for` matches the input `id`, and the placeholder resolves to the same input | Resolved |
| F3 | Debounce timer closes over render-time `commitSearch`; a category/tag change within 300ms is overridden by the stale navigation | Latest commit held in a ref updated each render (`commitSearchRef`, mirroring the `typing-effect.tsx` precedent); the timer invokes `commitSearchRef.current(nextValue)` so it reads the latest props at fire time. Typed text is never dropped (no cancel-on-prop-change) | "carries the latest category and tag when a prop change lands mid-debounce": type, advance 100ms, re-render with `writing`/`docker`, advance 200ms, assert exactly one navigate to page 1 with `writing`/`docker`/`q=convex` | Resolved |
| F4 | NFR-2 (tag names excluded from haystack) and NFR-3 (very long query) implemented but untested | No `convex/blog.ts` change; two tests added to `blog.listPublished` | "does not match a token that appears only in a tag name" (tag `convex`, no occurrence in title/excerpt/content → `{ posts: [], hasNext: false, totalMatches: 0 }`); "returns empty with totalMatches 0 for a very long token, without throwing" (`"x".repeat(10000)`) | Resolved |

## Evidence paths

- `src/components/features/blog/BlogSearchInput.tsx` — 44px clear target, visible `input-label`, latest-commit ref for the debounce timer
- `src/components/features/blog/__tests__/blog-content.test.tsx` — F1, F2, and F3 tests; all pre-existing debounce/clear/seeding tests unchanged and green
- `convex/__tests__/blog.listPublished.test.ts` — F4 tag-name-only and very-long-token tests; no change to `convex/blog.ts`
- `conductor/tracks/20261212-add-blog-full-text-search/verification/phase-R1.md` — this report

## Deviations

None. No new dependencies, no schema or generated-file changes, no opportunistic refactors; existing debounce, clear, and seeding behavior preserved (all pre-existing tests green unchanged).

## Notes

- The mid-debounce test also proves typed text survives a prop change: the single eventual navigation carries the typed query, so the fix reads latest props instead of cancelling the pending search.
- Lint baseline held exactly: 0 errors, 21 warnings (plus the baseline biome schema-version info) before and after.

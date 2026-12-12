# Review — Add blog full-text search

- **Track:** `20261212-add-blog-full-text-search`
- **Type:** feature
- **Branch:** `feat/20261212-add-blog-full-text-search`
- **Range:** `c1fa97de2c9c7a73383bd69b4a279f3c077df1ba..HEAD` (code review excluding `conductor/`; large-diff strategy: Phase 1 `8e9aa7b..971d10f`, Phase 2 `28cb4e4..52bc617`, integration `8e9aa7b..879bff0`)
- **Date:** 2026-12-12
- **Verdict:** PASS (round 1 PASS WITH FINDINGS; under `review.strict` on, all four Medium findings were fixed in Phase R1 and the delta re-review returned PASS with zero findings)

## Summary

All FR/AC requirements are implemented and tested; NFR-2/NFR-3 are implemented but their negative cases are untested (F4). Four Medium findings, all in the new search surface: two binding product-guideline violations in `BlogSearchInput` (F1, F2), a debounce stale-closure race (F3), and the untested NFR negatives (F4). No Critical/High findings. Changed-file sets match each phase's `Touches` union exactly; no new dependencies, no schema changes.

## Verification

Checks reused from `verification/integrated.md` (green at `879bff0`; zero code changed since, excluding `conductor/`):

| Layer | Command | Result | Evidence |
|---|---|---|---|
| static | `pnpm type-check` | pass | integrated.md |
| static | `pnpm lint` | pass (21 pre-existing baseline warnings, 0 errors) | integrated.md |
| static | `pnpm format:check` | pass | integrated.md |
| unit | `pnpm test` | pass — 64 files / 358 tests | integrated.md |
| unit | `pnpm test:coverage` | pass — lines 52.69%, functions 39.09% (floors 40/30) | integrated.md |
| build | `pnpm build` | pass | integrated.md |

## Requirements coverage

| ID | Status | Evidence |
|---|---|---|
| FR-1 | covered | tokenized AND matching over title+excerpt+content haystack; convex matcher tests |
| FR-2 | covered | exact `totalMatches` under query; exact-total test pages 1–4 |
| FR-3 | covered | `q` in schema/`loaderDeps`/prefetch; pagination preserves `q` |
| FR-4 | covered | debounced inline input, clear control, page-1 reset — style deviations F1/F2 |
| FR-5 | covered | count line + query-named zero-match empty state; UI tests |
| FR-6 | covered | 9 server + 11 UI matcher tests |
| NFR-1 | covered | diff name-only: 8 files, no schema/deps/generated changes |
| NFR-2 | partial | implemented (tag names excluded from haystack); untested negative → F4 |
| NFR-3 | partial | implemented by construction; untested long-query case → F4 |
| NFR-4 | covered | `hasNext` probe asserted true/true/false + beyond-end |
| AC-1..AC-8 | covered | per-requirement tests as recorded in phase evidence |

## Findings

### F1 (Medium) — Clear-search button touch target is 32px, below the 44px minimum

- **File:** `src/components/features/blog/BlogSearchInput.tsx:97`
- **What:** Clear button uses `size-8` (32×32px). product-guidelines.md Platform Conventions require ≥44×44px touch targets; codebase precedent for public icon controls is `h-11 w-11` (MobileNav), and the new clear-search Link in BlogContent correctly uses `h-11`.
- **Why:** Primary clear affordance is materially harder to hit on touch at 360px than every other new control.
- **Fix:** Use `size-11` for the button, compensating with negative margin if the row must stay compact. Add a class assertion test (MobileNav-style `h-11` check).
- **Requirement:** product-guidelines.md (touch targets ≥44×44px)
- **Test gap:** existing tests assert presence (getByRole), never size.

### F2 (Medium) — Search input label is sr-only, not visible as the guidelines require

- **File:** `src/components/features/blog/BlogSearchInput.tsx:75`
- **What:** Only label is `sr-only`; placeholder is the sole visible cue and disappears once typing starts. Guidelines require a visible associated label; placeholder is never the only label. Other form labels in `src/components` render visibly with `input-label`.
- **Why:** Adds to the a11y debt new code must not add to.
- **Fix:** Render a visible label (the `input-label` pattern above the wrapper, keeping `htmlFor`/`id` association); keep placeholder as hint only. Assert label visibility in tests.
- **Requirement:** product-guidelines.md (visible associated label)
- **Test gap:** `getByLabelText` passes with an sr-only label.

### F3 (Medium) — Debounce timer captures render-time category/tag/query and can override a newer navigation

- **File:** `src/components/features/blog/BlogSearchInput.tsx:62`
- **What:** `setTimeout(() => commitSearch(nextValue), …)` closes over the render's `commitSearch` (category/tag/query props). Changing category/tag within the 300ms window re-renders, but the pending timer still fires with stale filters, navigating back and discarding the user's click.
- **Why:** FR-3 requires category/tag preservation on query change; this race silently loses a navigation.
- **Fix:** Read latest props at fire time (refs updated each render) so the eventual search carries the current category/tag/query. Add a test: re-render with changed category/tag while a debounce is pending; assert the eventual navigate carries the new filters.
- **Requirement:** FR-3
- **Test gap:** no pending-debounce prop-change test.

### F4 (Medium) — NFR-2 and NFR-3 negative cases are implemented but untested

- **File:** `convex/blog.ts:123` (haystack) / `:71-74` (tokenization)
- **What:** Tag names excluded from haystack and unmatched long tokens degrade to zero results, but no test pins either: (1) token appearing only in a tag name must not match; (2) very long query returns empty with `totalMatches: 0`, no error.
- **Why:** Brief item 1 requires every NFR implemented and tested; both negatives rely on code inspection and could regress silently.
- **Fix:** Add two convex tests: tag-name-only token → no match; `"x".repeat(10000)` → `{posts: [], hasNext: false, totalMatches: 0}`.
- **Requirement:** NFR-2, NFR-3
- **Test gap:** this finding is the test gap.

## Plan compliance

- Both phases have Result/Checkpoint/Evidence; all 4 tasks `[x]` and implemented.
- Final code diff stays within the union of phase `Touches`; no deviations reported.
- No dropped tasks.

## Out of scope

- Stale `conductor/product.md` "Blog full-text search: deferred" line — post-review doc sync owned by the primary at completion, not a code finding.

## Debt

None deferred. `review.strict` is on: F1–F4 are all fixed in Phase R1 before the PR opens.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
|---|---|---|---|---|---|---|
| 1 | PASS WITH FINDINGS | 0 | 0 | 4 | 0 | — (Phase R1 appended) |

## Findings resolution (round 2 — delta re-review PASS)

- **F1 resolved.** `BlogSearchInput.tsx:104` now `size-11` (44×44px border box) with
  `-my-1.5 -mr-2`; negative margins shrink only the margin box in the flex row, not
  the hit area, and nothing clips it (no `overflow:hidden`; `px-4`/`py-3` absorb the
  offsets). Test `blog-content.test.tsx:347-355` asserts `size-11`, fails pre-fix.
- **F2 resolved.** Visible `<label className="input-label" htmlFor={inputId}>` above
  the wrapper (`BlogSearchInput.tsx:82`), `id` kept on the input (`:90`), placeholder
  demoted to a hint (`:94`). `ui/input.css` side-effect import (`:6`) genuinely styles
  the label on `/blog` (tokens from `variables.css`, loaded globally by
  `__root__.tsx:7-8`); the post-fix build contains exactly one `.input-label` rule.
  Test `blog-content.test.tsx:331-345` asserts tag/class/visibility/association;
  fails pre-fix.
- **F3 resolved.** Latest `commitSearch` held in `commitSearchRef` (`:62-63`, the
  `typing-effect.tsx:66-67` precedent); the debounce timer (`:69`) invokes
  `commitSearchRef.current(nextValue)` so category/tag/query are read at fire time
  while typed text is preserved. Clear path (`:72-76`) and unmount cleanup
  (`:41-46`) still clear the timer. Test `blog-content.test.tsx:357-376` types,
  rerenders mid-debounce, asserts one page-1 navigation with the new filters;
  fails pre-fix.
- **F4 resolved.** `convex/__tests__/blog.listPublished.test.ts:564-581` pins NFR-2
  (tag-named "convex" post does not match query "convex");
  `:583-598` pins NFR-3 (`"x".repeat(10000)` returns the empty shape without
  throwing). No `convex/blog.ts` change needed — the negatives already held.

Delta reviewed: exactly 3 files / 94 insertions / 4 deletions (`581508f..HEAD`
excluding `conductor/`). The CSS side-effect import matches the established
pattern (`ui/input.tsx:4`, `typing-effect.tsx:2`) and has no other visual effect
on `/blog`. No regressions; suite 358 → 363 tests, gate green at `90b2e55`
(`verification/phase-R1.md`).

## Doc sync

- `conductor/product.md`: the Open Questions bullet "Blog full-text search:
  deferred" is stale — updated in the completion commit to the resolved note
  (matching the content-freshness resolved-bullet pattern).
- `conductor/code_styleguides/`: verified current against the diff — no sync needed.
- README: no change (post-filter feature, no setup/build surface).

## History

- Round 1: PASS WITH FINDINGS (4 Medium, 0 Critical/High). Strict mode → Phase R1 fixes.
- Round 2 (delta re-review): PASS, zero findings. F1–F4 resolved.

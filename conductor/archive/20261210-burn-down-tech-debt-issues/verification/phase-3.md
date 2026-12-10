# Phase 3 Verification — Prev/next pagination and closeout

- Track: 20261210-burn-down-tech-debt-issues — Burn down open tech-debt issues and reconcile stale docs
- Phase: 3 — Prev/next pagination and closeout
- Date: 2026-12-10
- Branch: chore/20261210-burn-down-tech-debt-issues
- Base: f2800af2965104ea812d3bbdf8bf3aba4f3503b2
- Head (pre-evidence): d125118d99ad5d294b51174f2e726d515f7afcef (this evidence file is committed on top)
- Result: PASS

## Summary

`listPublished` no longer computes exact totals. It walks published posts in
order, skips the offset, collects `pageSize` matches, and probes one further
matching row (early stop) to answer `hasNext` exactly — including the
exact-multiple final page — while the walk itself stays bounded to the page
window plus skipped rows. `total`/`totalPages` are removed from the return
shape. The `Pagination` control is now prev / current-page / next with
correct disabled states, and `BlogContent` navigates via the router,
preserving `?page=N` URLs and the active category/tag search params. The
RM-2 roadmap row moved from Now to Dropped in its own commit.

## Commands

| Command | Exit | Evidence |
| --- | --- | --- |
| `pnpm type-check` | 0 | `tsc --noEmit` clean |
| `pnpm lint` | 0 | 21 pre-existing warnings in untouched files (baseline preserved, none added) |
| `pnpm format:check` | 0 | clean |
| `pnpm test` | 0 | 61 files / 288 tests passed (first run: 2 flaky failures in untouched files under worker load; retry green — see Notes) |
| `pnpm build` | 0 | built in 23.14s; `.output/nitro.json` generated |

Targeted pre-checks during implementation (threads pool; the default forks
pool twice failed to start workers in this environment with ~110 leftover
node processes): `convex/__tests__/blog.listPublished.test.ts` +
`contentApi.create/update` — 47 passed; `pagination.test.tsx` — 4 passed;
`blog-content.test.tsx` + `blog-index-prefetch.test.tsx` — 13 passed.

## Acceptance criteria

| AC | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| AC-1 (RM-2 part) | RM-2 row dropped with reason | PASS | `conductor/roadmap.md`: RM-2 removed from Now, added to Dropped with reason `completed via 20261210-burn-down-tech-debt-issues`; separate commit `294114d chore(conductor): drop roadmap item RM-2`. RM-5 row untouched. |
| AC-4 | Bounded hasNext query + prev/next pagination | PASS | Query boundary tests below; pagination component tests (disabled states, callbacks, filled-token current page); BlogContent navigation test preserving category/tag; full suite + build green. |
| AC-8 | Final verification green with build | PASS | Commands table above; evidence committed on top of `d125118`. |

## Consumers updated (old-shape grep)

Every consumer of `total`/`totalPages`/`listPublished` was grepped and updated:

- `convex/blog.ts` — `listPublished` rewritten to `{ posts, hasNext }`.
- `src/components/features/blog/BlogContent.tsx` — reads `data.hasNext`; mounts
  pagination when `page > 1 || data.hasNext`.
- `src/components/ui/pagination.tsx` — rewritten to `{ page, hasNext,
  onPageChange, className? }`; current page keeps the AA surface
  `bg-ubuntu-orange-filled` + `text-white` (never `--color-ubuntu-orange`),
  asserted by test.
- `src/routes/blog.index.tsx` — prefetches by query key only; no shape use,
  unchanged.
- Tests: `convex/__tests__/blog.listPublished.test.ts`,
  `convex/__tests__/contentApi.create.test.ts`,
  `convex/__tests__/contentApi.update.test.ts`,
  `src/components/features/blog/__tests__/blog-content.test.tsx`,
  new `src/components/ui/__tests__/pagination.test.tsx`, and
  `src/routes/__tests__/blog-index-prefetch.test.tsx` (deviation below).

Post-change grep evidence: `totalPages|\.total\b|listing\.total|data\.total`
in `src/` → no matches. In `convex/` → only the deliberate
`expect(first).not.toHaveProperty("totalPages")` assertion in
`blog.listPublished.test.ts`.

## Boundary tests

Query (`convex/__tests__/blog.listPublished.test.ts`):

- one page newest-first with `hasNext` true when a further page exists
- exact-multiple final page → `hasNext` false (probe finds no extra row)
- probe runs against the filtered set, not the whole published set (tag filter
  with untagged posts interleaved)
- tag membership and category-id filtering (slug-text lookalikes excluded)
- unknown category/tag slug → `{ posts: [], hasNext: false }`
- beyond-end page → empty, `hasNext` false
- fractional page/pageSize floored
- drafts and future-dated posts excluded, `hasNext` false

UI:

- Pagination: Prev disabled on page 1; Next disabled when `hasNext` false;
  Prev enabled past page 1; adjacent-page callbacks; current page carries
  `aria-current="page"` on the filled token.
- BlogContent: empty state with no pagination on page 1; beyond-end page
  keeps empty state with Prev enabled / Next disabled; `?page=N` navigation
  preserves category and tag.
- Route prefetch: loader still seeds the listing key for page/filter states;
  page 99 keeps the empty state.

## Commits

- `2ebf095 feat(blog): bound listPublished with hasNext probe`
- `1b34ba6 feat(blog): prev/next pagination from hasNext`
- `294114d chore(conductor): drop roadmap item RM-2`
- `d125118 style(test): format pagination test`
- this evidence commit on top of `d125118`

## Deviations

- `src/routes/__tests__/blog-index-prefetch.test.tsx` (outside Touches):
  mock listing shape updated from `{ posts, total, totalPages }` to
  `{ posts, hasNext }` and a `useNavigate` stub added, because the test
  renders the real `BlogContent`, which now reads `hasNext` and calls
  `useNavigate`. Type-check/full suite forced this update; no production
  route code changed.
- `convex/__tests__/contentApi.create.test.ts` and
  `convex/__tests__/contentApi.update.test.ts` are inside the `convex/__tests__/`
  Touches glob; recorded here because they consumed `listing.total` only as a
  zero-check and now assert empty posts + `hasNext` false.

## Notes

- First full `pnpm test` run reported 2 failures in untouched files
  (one visible: `RichTextEditor accessible name` Phase 2 a11y test, a
  render-time timeout symptom) with 286/288 passing; the immediate retry
  passed 288/288. The default forks pool also twice failed to start workers
  in this environment during targeted runs (leftover node processes); the
  threads pool ran the targeted suites green. No test was modified for this.
- Tower stale-run cleanup note: 6 .conductor/runs/*.json files pointing at
  deleted branches are removed at the tower completion gate — gitignored
  tower-root state, doctor-to-zero check at tower gate; this phase only
  records the note, does not delete run files.

## Primary verification

- 2026-12-10, primary (orchestrator): phase guard — `can_squash: true`,
  no unreported commits, no secret violations. Flagged
  `state_violations: conductor/roadmap.md` and outside-touches
  (`BlogContent.tsx`, its test, `pagination.test.tsx`,
  `blog-index-prefetch.test.tsx`) accepted: P3.T3 orders the RM-2 roadmap
  drop as its own commit and P3.T2 names the BlogContent rewire; the
  prefetch-test update is a forced mock-shape deviation (below).
- Independent rerun: `pnpm type-check && pnpm lint && pnpm format:check &&
  pnpm test && pnpm build` — exit 0 (21 pre-existing lint warnings
  unchanged; build green, `.output/nitro.json` generated). AC-1 (RM-2 dropped
  to Dropped with reason, RM-5 untouched), AC-4 (bounded hasNext probe,
  prev/next pagination, `?page=N` preserved, filled-token current page),
  AC-8 (final verification incl. build) pass.
- Squash: the five phase commits (incl. the separate RM-2 drop commit
  `294114d`) squash into a single phase commit per track config; the RM-2
  roadmap diff is carried in it. Deviations accepted:
  `src/routes/__tests__/blog-index-prefetch.test.tsx` mock-shape update
  (forced by the new `{ posts, hasNext }` shape; no production route change).
  Tower stale-run cleanup remains a tower-gate note (gitignored run files
  pointing at deleted branches), not executed here.

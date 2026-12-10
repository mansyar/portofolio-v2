# Review: Add content-freshness signals to the admin dashboard

- **Track:** `20261210-add-content-freshness-signals`
- **Type:** `feature`
- **Branch:** `t3/content-freshness-signals`
- **Range:** `4c360eb0ff59974c0305f848e7c681ac04d370cc..a0796527c29e1d1a25f5d7b687e199175a8ef2c5`
- **Date:** `2026-12-10`
- **Verdict:** `PASS`

## Summary

The implementation meets the spec: optional `updatedAt` maintenance with legacy fallback, one pure shared freshness module (90d/90d/180d), an admin-gated bounded oldest-first summary query, the dashboard queue, and text-carried list badges. All configured checks pass on the final code tree. Two findings remain, both mechanical and in scope: agent content-API edits do not maintain `updatedAt` (Medium), and the queue date uses an ambiguous locale format (Low). Under `review.strict: true` both are fixed in the review-fix round before the PR.

## Verification

Reused from `verification/integrated.md` (passed on `a079652`; zero non-`conductor/` changes since).

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| test | `pnpm test` | pass (309/309) | `verification/integrated.md` |
| coverage | `pnpm test:coverage` | pass (lines 50.54%, functions 36.47%) | `verification/integrated.md` |
| lint | `pnpm lint` | pass (0 errors) | `verification/integrated.md` |
| format | `pnpm format:check` | pass | `verification/integrated.md` |
| typecheck | `pnpm type-check` | pass | `verification/integrated.md` |
| build | `pnpm build` | pass | `verification/integrated.md` |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1, P1.T2 | `convex/__tests__/dashboard.freshness.test.ts` | partial (see F1) |
| FR-2 | P1.T1, P1.T3 | `convex/__tests__/dashboard.freshness.test.ts` | covered |
| FR-3 | P2.T2 | `src/routes/__tests__/admin-dashboard.test.tsx` | covered |
| FR-4 | P2.T1, P2.T3 | `src/routes/__tests__/admin-dashboard.test.tsx` | covered |
| FR-5 | P1.T1, P1.T3 | `convex/__tests__/dashboard.freshness.test.ts` | covered |
| FR-6 | P1.T1–T3, P2.T4 | phase evidence + `verification/integrated.md` | covered |
| NFR-1 | all | diff inspection (admin-only surfaces) | covered |
| NFR-2 | P1.T1 | single pure `convex/lib/freshness.ts` | covered |
| NFR-3 | all | no dependency/config changes in diff | covered |
| AC-1 | P1.T2 | mutation + fallback tests | partial (see F1) |
| AC-2 | P1.T3 | query counts/order/gate tests | covered |
| AC-3 | P2.T2 | queue row/link/empty/loading tests | covered |
| AC-4 | P2.T1, P2.T3 | stale/fresh badge text tests | covered |
| AC-5 | P1.T1 | boundary + future-clamp tests | covered |
| AC-6 | P2.T4 | full chain incl. build + coverage gate | covered |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- **F1 — Agent content-API edits do not maintain updatedAt**
  - **File:** `convex/contentApi.ts:260`
  - **What:** `contentApi.update` patches only caller-supplied fields and `contentApi.create` inserts without `updatedAt`. A long-published post edited via the agent API keeps its old effective timestamp and stays stale despite a genuine edit.
  - **Why:** FR-1's fallback rules exist to refresh on content edits; the agent API is a real edit path for posts.
  - **Fix:** Set `updatedAt: Date.now()` in `contentApi.create`'s insert and `patch.updatedAt` in `contentApi.update` (incl. patch type), matching `blog.ts`.
  - **Requirement:** FR-1, AC-1
  - **Test gap:** Add a test rewinding a published post's timestamps, calling `contentApi.update`, asserting `updatedAt` bumped.

### Low

- **F2 — Queue last-updated date uses locale-ambiguous numeric format**
  - **File:** `src/routes/admin/index.tsx:130`
  - **What:** `toLocaleDateString()` renders locale-dependent numeric dates, contrary to the product-guidelines date convention (`12 Jan 2026`).
  - **Why:** Guideline non-compliance; ambiguous day/month order.
  - **Fix:** `format(item.effectiveTimestamp, "d MMM yyyy")` via date-fns, as in the newsletter list.
  - **Requirement:** FR-3; `conductor/product-guidelines.md` Dates
  - **Test gap:** Dashboard test mirrors `toLocaleDateString()`; assert a literal `d MMM yyyy` string after the fix.

## Overrides

- <none>

## Plan compliance

Both phases carry Result/Checkpoint/Evidence; all 7 tasks are `[x]` and implemented. Phase diffs match their `Touches` exactly; the cross-phase diff stays within the Touches union. Recorded deviations (requireAdmin naming, kind-explicit `effectiveTimestamp`, toggles unbumped per FR-1, badge props, badge tests housed in the dashboard test file) are consistent with the diffs. No undocumented out-of-Touches files. Volume strategy: large (>300 lines) — per-phase diffs plus cross-phase integration diff.

## Out of scope

- Publish-state toggles (`togglePublish`/`toggleStatusBulk`/`setPublished`) deliberately do not bump `updatedAt`, consistent with FR-1's enumerated list.
- Domain-rewrite and seed writes rely on the lazy legacy fallback.
- Queue truncation beyond the default 10 rows has no "showing X of Y" indicator; FR-2 requires only a bounded queue and per-type counts are shown in full.

## Debt

- <none — strict mode: F1 and F2 are fixed in the review-fix round, not deferred>

## Doc sync

`updated` — pre-review sync (`7d71841`) added the freshness capability to `product.md` and a dated tech-stack note; post-review sync amended the tech-stack note to name agent content-API `updatedAt` maintenance (F1 fix).

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS WITH FINDINGS → PASS | 0 | 0 | 1 | 1 | 2 (F1, F2 fixed via trivial-fix fast path, `verification/phase-R1.md`; no delta re-review required — Medium/Low only) |

# Phase R1 — Review Fixes

**Result:** verified (trivial-fix fast path, conductor-review §7.2)
**Findings resolved:** F1 (Medium), F2 (Low)
**Date:** 2026-12-10

## Fixes

- **F1:** `convex/contentApi.ts` — `create` insert now sets `updatedAt: now`; `update` adds `updatedAt` to the patch (typed) after capturing the caller-field list, so the reported `updated` fields and audit `fields` metadata are unchanged.
- **F2:** `src/routes/admin/index.tsx` — queue date now `format(item.effectiveTimestamp, "d MMM yyyy")` (date-fns), matching product-guidelines.

## Tests

- `convex/__tests__/contentApi.update.test.ts`: new "bumps updatedAt on edit so freshness signals refresh" — rewinds a published post 214d, PATCHes title via content API, asserts `updatedAt > stale`, `publishedAt` unchanged, `updated: ["title"]` unchanged.
- `convex/__tests__/contentApi.create.test.ts`: draft-create test asserts `updatedAt` is a number.
- `src/routes/__tests__/admin-dashboard.test.tsx`: queue-date expectation now uses explicit `d MMM yyyy` format instead of mirroring `toLocaleDateString()`.

## Commands run

| Command | Result | Summary |
| --- | --- | --- |
| `pnpm exec vitest run convex/__tests__/contentApi.create.test.ts convex/__tests__/contentApi.update.test.ts convex/__tests__/dashboard.freshness.test.ts src/routes/__tests__/admin-dashboard.test.tsx` | pass | 62/62 |
| `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` | pass (exit 0) | tsc clean; biome 0 errors, 22 warnings (21 pre-existing + 1 test assertion, since removed); 310/310 tests; build complete |
| `pnpm exec vitest run convex/__tests__/contentApi.update.test.ts` (after warning cleanup) | pass | 16/16 |
| `pnpm exec biome check <changed files>` | pass | 1 pre-existing warning (`admin/index.tsx` skeleton key) |

No High/Critical findings were fixed, so per the fast path no delta re-review round is required; verdict updates to PASS in `review.md`.

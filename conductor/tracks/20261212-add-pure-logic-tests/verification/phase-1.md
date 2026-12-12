# Phase 1 Verification — Sanitize + Validation Tests

- **Track:** `20261212-add-pure-logic-tests`
- **Phase:** 1 (P1.T1 sanitize, P1.T2 validation)
- **Date:** 2026-12-12
- **Branch:** `chore/20261212-add-pure-logic-tests`
- **Base:** `c48fc9d012ac5ef0fd9a9af1fbd00f9e27847fa4`
- **Head (code):** `59a47ddda244d65615a9132b42b35b49abd41239`
- **Result:** PASS (verification command exit 0)

## Commits

| Task | Commit | Files |
|------|--------|-------|
| P1.T1 | `24e705c397c9fcac17d579359c91e8d30b746f97` | `src/lib/__tests__/sanitize.test.ts` |
| P1.T2 | `59a47ddda244d65615a9132b42b35b49abd41239` | `convex/__tests__/validation.test.ts` |

## Commands

| Command | Attempt | Result |
|---------|---------|--------|
| `pnpm test src/lib/__tests__/sanitize.test.ts convex/__tests__/validation.test.ts` | 1 | FAIL 1/44 — `data:text/html` in `<img src>` is retained by the current config; case removed rather than pinned (see Notes) |
| `pnpm test src/lib/__tests__/sanitize.test.ts convex/__tests__/validation.test.ts` | 2 | PASS 44/44 |
| `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 1 | FAIL exit 1 at lint — 2 format errors: quote style in `sanitize.test.ts` and a scratch probe file (see Notes) |
| `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 2 | PASS exit 0 — `tsc` clean; Biome 0 errors (21 pre-existing warnings in unrelated files); format clean; Vitest 73 files / 617 tests passed |

## Acceptance Criteria

| AC | Criterion | Evidence | Result |
|----|-----------|----------|--------|
| AC-1 (P1.T1) | `sanitizeHtml` allow/strip contract pinned: allowed markup + safe schemes retained; script/style/iframe/form/svg/math/event-handler/`javascript:`/other dangerous schemes stripped; malformed/empty/nullish input handled without throwing | `src/lib/__tests__/sanitize.test.ts` (35 tests) | PASS |
| AC-2 (P1.T2) | Media validation pinned: exact MIME allowlist, exact-match accept/reject boundaries, size constants (`MAX_FILE_SIZE`, `MAX_FILE_SIZE_MB`) and agreement, `formatFileSize` B/KB/MB/GB boundaries and rounding | `convex/__tests__/validation.test.ts` | PASS |

Combined targeted run: 44/44 tests passed. Full suite: 617/617 passed.

## Deviations

None. Only the two in-scope test files and this evidence file were changed. No production code was modified and no FR-6 fix was required.

## Notes

- **`data:text/html` in `<img src>` finding:** the current DOMPurify configuration retains a `data:text/html` URI when used as an `<img src>` (inert in that context; the navigable `<a href>` case is stripped). This retention is deliberately **not** pinned as contract, and production behaviour was not changed in this tests-only phase. Recommend the primary file an issue or decide at the Dependabot #25 review (`isomorphic-dompurify` 2→4).
- **Assertion style:** sanitize assertions are security-outcome based (`toContain` / `not.toContain`) rather than exact-serialisation snapshots, except for simple passthroughs — this de-risks the upcoming 2→4 upgrade. The rationale is recorded in the `sanitize.test.ts` file header.
- **Untested out-of-domain inputs (deliberate):** `formatFileSize` negative / ≥1 TiB / `NaN` inputs are not pinned or fixed — the sole caller passes an `ArrayBuffer` `byteLength` and `MAX_FILE_SIZE`, so these are outside the function's contract. Truthy non-string runtime input to `sanitizeHtml` is likewise outside its `string` contract and untested; falsy nullish input is covered.
- **Scratch probe file:** a probe test (`src/lib/__tests__/probe-sanitize.test.ts`, used during exploration) was present during the first full-verification attempt and failed the format check. It was not tracked by git and was absent by the re-run; it is not part of this change.
- Lint's 21 warnings and the Biome schema-version info notice are pre-existing in unrelated files; there are 0 errors.

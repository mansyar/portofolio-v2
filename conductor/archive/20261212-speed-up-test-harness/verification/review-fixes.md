# Review Fixes — 20261212-speed-up-test-harness

Round 1 (review verdict: PASS WITH FINDINGS; one Low finding, fixed).

## F1 (Low) — Narrow Vitest project includes

- **Finding:** `vite.config.ts` project includes (`convex/**/*.test.ts`,
  `src/**/*.test.{ts,tsx}`) matched today's tree exactly (71 files) but a future
  `convex/**/*.test.tsx`, `*.spec.*`, or `.js/.jsx` test would match neither
  project and be silently dropped from `pnpm test` and coverage.
- **Fix:** Broadened both project includes to
  `**/*.{test,spec}.{ts,tsx,js,jsx}` within their areas (mirrors Vitest's
  default discovery), with a config comment stating the intent. Current-tree
  behavior unchanged.
- **Verification (primary re-run, foreground):**
  - `pnpm test` — exit 0; 71 files / 569 tests passed (identical to pre-fix).
  - `pnpm test:coverage` — exit 0; lines 59.7% / functions 47.2% (identical).
  - `pnpm format:check` — exit 0.

## Doc spots corrected in the same round

The pre-review doc sync updated `conductor/tech-stack.md` body rows but missed
stale floor statements elsewhere; corrected here and recorded as post-review
doc sync (`updated`):

- `conductor/workflow.md` coverage config block: lines 40 / functions 30 → 55 / 42.
- `conductor/workflow.md` "Coverage gate is a ratchet" prose: appended the
  2026-12-12 measured actuals (59.7 / 47.2 over 569 tests) and floor 55 / 42.
- `conductor/tech-stack.md` Open Questions #1: floor stated as 55% / 42%.

No other findings. No Critical/High/Medium. No test files changed.

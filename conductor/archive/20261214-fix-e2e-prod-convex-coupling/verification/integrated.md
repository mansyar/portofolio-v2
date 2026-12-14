# Integrated verification — 20261214-fix-e2e-prod-convex-coupling

Primary-run (not phase-advocate-reported) verification of the integrated
branch tip `fd38a27` after all three phases verified.

## Accumulated verification command

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`
(augmented from the workflow `verify_phase` because the final phase's
verification includes the browser layer; `VITE_CONVEX_URL` verified UNSET,
dummy default `http://127.0.0.1:9` from `playwright.config.ts` exercised).

## Result — exit 0 at every stage

- type-check: 0 (`tsc --noEmit` clean)
- lint: 0 (Biome, 0 errors; 21 pre-existing warnings in untouched files)
- format:check: 0
- test: 0 — 82 test files / 698 tests passed, including the new
  loader-degradation suite (16 tests), home-degradation tests (2), and the
  missing-env client test (1)
- test:e2e: 0 — 6/6 Playwright specs passed (home, about, projects, blog,
  navigation, command palette) against the dummy unreachable backend

## Anti-regression

Full shipped unit suite ran (698 tests) plus the full e2e layer (6 specs);
no test was weakened or skipped. Branch diff vs base `main` @ `a4af49d`:
30 files changed (incl. conductor state/evidence), 1384 insertions,
89 deletions.

## Deviations recorded across phases

1. Phase 2: new `src/components/features/home/HomeSectionErrorBoundary.tsx`
   (per-section boundary; no generic React error boundary existed) and an
   explicit "No skills found." empty state in `SkillsSection`.
2. Phase 3 (P3.T2): new `src/lib/convex/__tests__/client.test.ts` proving
   the missing-env import throw persists; `src/lib/convex/client.ts`
   untouched.
3. Phase 3 rework 1: `degradeQuery` forces `retry: false` so a failing
   query degrades after a single attempt instead of after TanStack's
   default retry backoff (~7s, past the 5s e2e expectation).
4. Phase 3 rework 2: bounded wait in `degradeQuery` (2000ms default,
   overridable) — the disconnected `ConvexReactClient.query` promise never
   settles, so the race is what lets loaders seed fallbacks on client
   navigation (spec timeout edge case). About hydration remedy: the about
   loader returns degraded results as loader data and the three about
   sections accept optional `initial*` props spread as `initialData`,
   because no query-cache dehydration is wired and the client cache starts
   empty.
5. Coverage floor in `vite.config.ts` is 59 lines / 47 functions; the spec
   text citing 55/42 is stale (noted at plan time; floor unchanged).

## Coverage layers exercised

Static (type-check, lint, format) + unit (Vitest) + build (webServer
`pnpm build` inside Playwright run) + browser smoke/e2e (Playwright,
dummy backend). All green.

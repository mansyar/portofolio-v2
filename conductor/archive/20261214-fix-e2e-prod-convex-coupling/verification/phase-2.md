# Phase 2 Verification — Home sections empty states

- Track: 20261214-fix-e2e-prod-convex-coupling — Decouple e2e tests from production Convex
- Phase: 2 — Home sections empty states (P2.T1, P2.T2)
- Date: 2026-12-14
- Branch: fix/20261214-fix-e2e-prod-convex-coupling
- Base commit: 757bbd155e0a2dea983696f6d06c848d1eb49e55
- Head commit: 7ed8117 (code + tests; this evidence file is committed separately afterwards)
- Result: verified

## Summary

Home's suspense sections no longer propagate a rejected query to the route
error fallback. Each section (`SkillsSection`, `ProjectsSection`,
`BlogSection`) was split into a presentational view and a data component;
// the exported section wraps the data component in a new per-section
`HomeSectionErrorBoundary` whose fallback renders the view with an empty
array — i.e. the section's existing empty state. The hero terminal's
featured-projects query gets the same treatment in `src/routes/index.tsx`:
the boundary renders `TerminalSession` with `projects={[]}` inside the
existing `TerminalWindow`, so the terminal tolerates missing featured
projects. Happy path markup for non-empty data is unchanged; only
`SkillsSection` gained an explicit empty state ("No skills found." in the
same dashed-box style as the other sections) instead of four empty cards.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| type-check | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` (first stage) | 0 | `tsc --noEmit` clean |
| lint | `pnpm lint` (second stage of the same chain) | 0 | Biome: no errors; 21 pre-existing warnings (noArrayIndexKey, noNonNullAssertion, useOptionalChain in untouched files) and 1 info (biome.json schema version notice) |
| format | `pnpm format:check` (third stage of the same chain) | 0 | Biome format check clean |
| test | `pnpm test` (fourth stage of the same chain) | 0 | Vitest: 81 test files passed, 694 tests passed (includes 2 new home-degradation tests) |

The full chain was run exactly as written in the brief, synchronously in
the foreground.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-3 | Home suspense sections render empty states on rejected queries; static shell intact | `src/routes/__tests__/home-degradation.test.tsx`: full-home render under a rejecting QueryClient asserts "No skills found.", "No featured projects found.", "No blog posts found.", each section heading still present, no "Something went wrong" fallback, hero heading and "Let's Work Together" / "Get in Touch" CTA present | Verified |
| P2.T1.2 | Terminal tolerates missing featured projects | Same test: after advancing fake timers the terminal viewport shows the typed `$ls projects` session (rendered with `projects={[]}`) instead of the error fallback | Verified |
| AC-3 | Home degradation tests prove rejected query → empty state (not error fallback, not blank crash) | `home-degradation.test.tsx` degradation case above; full suite green (694 tests) | Verified |
| NFR-2 | Happy path unchanged | Seeded-cache case in the new test renders real data ("TypeScript", "Seeded Project", "Seeded Post") with no empty-state messages; section views render identical markup for non-empty data | Verified |

## Evidence paths

- `conductor/tracks/20261214-fix-e2e-prod-convex-coupling/verification/phase-2.md` (this file)
- `src/routes/__tests__/home-degradation.test.tsx` (new degradation + happy-path tests)
- Code commit `7ed8117` on `fix/20261214-fix-e2e-prod-convex-coupling`

## Deviations

- `src/components/features/home/HomeSectionErrorBoundary.tsx` (new file): shared
  per-section error boundary placed next to the home sections, as anticipated
  by the brief. Small hand-rolled class component because no generic React
  error boundary exists in `src/` and `react-error-boundary` is not a
  dependency. Suspension still propagates to each section's existing
  `Suspense` boundary — only errors are caught.
- `SkillsSection` empty state: added minimal "No skills found." copy in the
  existing dashed-box style (consistent with "No featured projects found." /
  "No blog posts found.") — previously an empty result rendered four empty
  category cards.

## Notes

- Approach chosen from the brief's options: kept `useSuspenseQuery` (happy
  path and streaming SSR unchanged) and added per-section error boundaries
  with empty-state fallbacks, rather than switching to non-suspense
  `useQuery` or awaiting the degraded query in the home loader.
- No `any`/unexplained casts added; section data types come from
  `FunctionReturnType` over the Convex API.
- Verification took three attempts, all within scope of the new test file:
  (1) Biome format findings in the new test — reformatted; (2) terminal
  assertion ran before the typed session progressed — advance fake timers
  4000 ms added; (3) the `whoami` lines had scrolled out of the terminal's
  9-line viewport (`$ls projects` visible) — assertion corrected to the
  visible command. Final run: exit 0 across the whole chain.
- Lint warnings (21) and the biome.json schema-version info are pre-existing
  and in files untouched by this phase.
- Phase 3 scope untouched: `playwright.config.ts`, docs, admin routes,
  backend/schema, and the missing-env throw in `src/lib/convex/client.ts`.

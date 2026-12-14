# Decouple e2e tests from production Convex — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Public pages degrade gracefully when the Convex backend is unreachable: route loaders and home data sections render empty/fallback states instead of throwing. Playwright e2e then runs against a dummy unreachable backend URL, making the suite deterministic and independent of production availability.

## Problem / Motivation

`playwright.config.ts` defaults `VITE_CONVEX_URL` to the production backend (`https://api.ansyar.dev`) because the app throws at import time without it (`src/lib/convex/client.ts`) and the seven public loaders that `await ensureQueryData` reject when Convex is unreachable, surfacing the route error fallback. The e2e suite therefore passes/fails based on production Convex availability, and its assume-markers-render-without-backend edge case is false. CI determinism — the property the RM-18→22 test arc established — does not hold for e2e.

## Goals & Success Metrics

- **Goal:** e2e runs green with no reachable backend; production misconfiguration (missing env) still fails fast.
- **Metric:** `pnpm test:e2e` passes with `VITE_CONVEX_URL` unset (dummy default) while no backend listens; unit tests prove each public loader resolves instead of rejecting when its query rejects; full gates green and coverage floor (55/42) held.

## Scope

### In Scope

- A shared degradation helper for Convex prefetch/ensure calls: query errors resolve to a fallback instead of throwing.
- All seven public awaited loaders (`about`, `blog.index`, `blog.$slug`, `projects.index`, `projects.$slug`, `skills`, `uses`) use the helper; their components render defined empty states with no data.
- Home data sections (`SkillsSection`, `ProjectsSection`, `BlogSection`, terminal featured-projects) render empty states when their suspense queries reject.
- `playwright.config.ts`: dummy unreachable URL default (env override still honored), comment updated.
- Regression tests: loader-degradation unit tests; existing e2e specs pass against the dummy backend.

### Out of Scope

- Admin routes (auth/backend-required; degradation is meaningless there).
- Running a local Convex dev backend for e2e.
- Changing the missing-env import-time throw in `client.ts`.
- Any Convex backend/schema changes.

## Bug Details

- **Reproduction steps:**
  1. Unset `VITE_CONVEX_URL` → app throws at import (`client.ts:9-14`).
  2. Set `VITE_CONVEX_URL` to an unreachable dummy URL → awaited loaders reject → route error fallback instead of page shell.
- **Expected behavior:** Public pages render their shell and empty/fallback states with the backend unreachable; missing env remains a loud config error.
- **Actual behavior:** Pages require a reachable backend; e2e defaults to production Convex to compensate.
- **Root-cause hypothesis:** No degradation path exists — loader query errors propagate to the router's `defaultErrorComponent` (`router.tsx:50`); there is no shared fallback helper.
- **Regression test:** Loader unit tests with a rejecting query client fail before the fix (loader rejects) and pass after (loader resolves); e2e against the dummy URL fails before (error fallback) and passes after.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | A shared helper wraps Convex prefetch/ensure calls so query failures resolve to a fallback value instead of throwing | must |
| FR-2 | All seven public awaited loaders (`about`, `blog.index`, `blog.$slug`, `projects.index`, `projects.$slug`, `skills`, `uses`) resolve without data when Convex is unreachable, and their components render empty states | must |
| FR-3 | Home data sections render empty states when their suspense queries reject, without breaking the static shell (hero, terminal chrome) | must |
| FR-4 | `playwright.config.ts` defaults `VITE_CONVEX_URL` to a dummy unreachable URL when unset; an explicit env value still wins | must |
| FR-5 | Missing `VITE_CONVEX_URL` still throws at import time (unchanged `client.ts` behavior) | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | E2E determinism: no network dependency on production; retries remain 0; no real timers/waits added |
| NFR-2 | Happy path unchanged: with Convex reachable, rendering and data are identical to today |
| NFR-3 | Degradation masks only query/backend failures — config errors (missing env) stay loud |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | With the dummy default URL and no backend listening, all public pages render their shell in e2e (`pnpm test:e2e` green) | FR-2, FR-3, FR-4 |
| AC-2 | Unit tests show each public loader resolves (does not reject) when its query rejects | FR-1, FR-2 |
| AC-3 | Home sections render empty states with queries rejecting, shell intact | FR-3 |
| AC-4 | Missing `VITE_CONVEX_URL` still throws at import | FR-5, NFR-3 |
| AC-5 | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` green; coverage floor 55/42 held | NFR-1, NFR-2 |

## Edge Cases

- Connection refused vs HTTP 500 vs timeout from the backend — all degrade identically.
- Partial failure: one query in a multi-query loader fails, others succeed — degrade per query, not whole page.
- Dummy URL must fail fast and deterministically (closed local port), never resolve to a real service.

## Dependencies

- **Tracks:** none (depends on RM-22's e2e suite, already merged)
- **External:** none

## Open Questions & Assumptions

- **Assumption:** Components already handle empty arrays/undefined gracefully in most cases; any that crash on missing data get minimal empty-state guards in this track.
- **Assumption:** `projects.$slug`/`blog.$slug` with no data render a not-found/empty state rather than throwing — implementer confirms current component behavior during Phase 1.

## References

- Issue #48 (source), `playwright.config.ts:20-33`, `src/lib/convex/client.ts:7-20`, `src/router.tsx:50`

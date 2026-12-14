# Phase 3 verification — Playwright dummy backend, missing-env evidence, docs, full gates

- Track: `20261214-fix-e2e-prod-convex-coupling` (Issue #48), Phase 3
- Branch: `fix/20261214-fix-e2e-prod-convex-coupling`
- Base: `909d29df9f771f23f2c290a64dac91144b3394c1`
- Code/docs commit: `a59b5cb4c8565c70a533a1a9f24d2d2353043595`
- Status: **failed** — Phase 3 changes implemented as briefed; the full verification chain fails at e2e for a genuine Phase 1/2 degradation-timing reason (below). No e2e spec was weakened and no app code outside Phase 3 scope was changed.

## Tasks

- **P3.T1 (FR-4, AC-1) — done.** `playwright.config.ts`: default changed from `https://api.ansyar.dev` to `http://127.0.0.1:9`; env override preserved verbatim (`process.env.VITE_CONVEX_URL ?? ...`); comment rewritten to explain the dummy unreachable default (e2e must not depend on production Convex; public pages degrade gracefully — Phases 1–2; closed port fails fast/deterministically). Nothing else in the config touched (retries, webServer port/command, projects unchanged).
- **P3.T2 (FR-5, AC-4) — done.** Missing-env throw still fires at import time: new test `src/lib/convex/__tests__/client.test.ts` stubs `VITE_CONVEX_URL` to `""`, calls `vi.resetModules()`, and expects `import("../client")` to reject with `Missing VITE_CONVEX_URL environment variable. Please set it to your self-hosted Convex backend URL.` Targeted run: `pnpm exec vitest run src/lib/convex/__tests__/client.test.ts` → **1 passed (1)**. `src/lib/convex/client.ts` untouched: `git diff 909d29d -- src/lib/convex/client.ts` is empty (also empty in the working-tree diff before commit).
- **P3.T3 (AC-1, AC-5) — partial.** Doc sync done (below). Full verification chain run; e2e fails (below), so AC verification cannot be signed off in this phase.

## Doc sync (P3.T3)

- `README.md` (`pnpm test:e2e` row): removed "defaulting to the public deployment URL … needs a reachable Convex backend"; now states the dummy unreachable default with the env override honored.
- `conductor/tech-stack.md` (browser-smoke row): "`VITE_CONVEX_URL` defaulting to the public deployment URL (env-overridable)" → "defaulting to a dummy unreachable URL (env-overridable)".
- Unrelated production-URL prose (domains, `api.ansyar.dev/http` helper notes, route fallbacks) left untouched, per brief.

## Verification

Exact command (foreground): `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`

Env precondition: shell env `VITE_CONVEX_URL` verified unset (`UNSET`) before the run and no `.env.local` exists in the worktree (`Test-Path .env.local` → `False`), so the dummy-default path was exercised. The dummy URL is a closed local port by construction; no backend is reachable at it.

### Attempt 1 (exact chain) — exit 1

- `pnpm type-check`: passed.
- `pnpm lint`: passed with pre-existing warnings (21 warnings; biome schema-version infos) — chain continued.
- `pnpm format:check`: passed.
- `pnpm test`: **82 test files passed, 695 tests passed** (Phase 2 baseline 81/694 + the new missing-env test file/test).
- `pnpm test:e2e`: **4 passed, 2 failed (44.9s)**, exit 1.
  - Passed: home structural markers, projects direct page, blog direct page, command palette.
  - Failed: `e2e/navigation.spec.ts` — after clicking Projects, `h1 /Projects/` not visible within 5000ms (error-context shows `main: BOOTING_SYSTEM...`, i.e. router pending component still up during client-side navigation).
  - Failed: `e2e/public-pages.spec.ts` (about) — `h1 /Muhammad Ansyar Rafi Putra|Full Name/` not visible within 5000ms (error-context shows `main` with `Experience`/`Education` h2s but no ProfileSection h1).

### Investigative run (not an exact-chain attempt) — exit 1

To rule out a port-9-specific effect ("bad port" fetch rejection), the dummy was temporarily changed to `http://127.0.0.1:59998` and only `pnpm test:e2e` was run: server fetches failed instantly with `ECONNREFUSED 127.0.0.1:59998`, and the result was identical — **4 passed, 2 failed (37.5s)**, same two specs. The dummy was then reverted to `http://127.0.0.1:9` (the brief's example; deterministically closed). Port choice is not the cause.

No further exact-chain attempts were burned: the failure mechanism is port-independent (below), so attempts 2–3 on the unchanged tree would reproduce attempt 1.

## Root cause (genuine Phase 1/2 gap, outside Phase 3 touches)

Phase 1's `degradeQuery` seeds the fallback only when `ensureQueryData` **rejects**. In the real build/browser that rejection is delayed past Playwright's default 5s expect timeout:

- Server-side (about): `ConvexHttpClient` fails instantly, but TanStack Query's default retry policy (3 retries, exponential delays 1s+2s+4s ≈ 7s) delays the final rejection that triggers the seeded `null` profile — so `ProfileSection`'s suspense query has not resolved to the fallback `Full Name` h1 within 5s.
- Client-side (navigation): the projects route loader + suspense query against the unreachable backend stays pending (retry/reconnect behaviour of the real Convex client), so the router pending component (`BOOTING_SYSTEM...`) is still shown at timeout. The direct `/projects` test passes because its h1 is static, outside Suspense/loader.

Phase 1/2 unit tests mock an instantly-rejecting query client, so this timing behaviour was not exercised until this real-browser run. Per the brief ("if one fails for a genuine reason, stop and report rather than weakening the spec"), no spec was edited and no Playwright timeout was raised. The smallest correct fix belongs to a Phase 1/2 follow-up (outside this phase's Touches): e.g. pass `retry: false` to `ensureQueryData` in `degradeQuery` (`src/lib/convex/degrade-query.ts`) and/or set an explicit convex-query retry policy on the router `QueryClient` (`src/router.tsx`), then re-run this phase's chain.

## Files changed

Committed in `a59b5cb4c8565c70a533a1a9f24d2d2353043595`:

- `playwright.config.ts` — dummy unreachable default + comment (P3.T1)
- `src/lib/convex/__tests__/client.test.ts` — missing-env import-throw test (P3.T2)
- `README.md` — e2e row production-default statement (P3.T3)
- `conductor/tech-stack.md` — browser-smoke row production-default statement (P3.T3)

This evidence file is committed separately afterwards, per the brief's two-commit structure. `src/lib/convex/client.ts` is unchanged (empty diff vs base).

## Deviations

- `src/lib/convex/__tests__/client.test.ts` (new): outside the plan's Phase 3 Touches, as expressly contemplated by the brief's P3.T2 ("if that needs a small test file, keep it minimal under `src/lib/convex/__tests__/` and record it as a deviation"). It is the runnable missing-env proof; the throw in `client.ts` is neither weakened nor removed.
- Investigative port change during diagnosis (`127.0.0.1:59998`, e2e-only run) was reverted before the code commit; final committed default is `http://127.0.0.1:9`.

## Notes for the primary

- Coverage floor in `vite.config.ts` untouched (59 lines / 47 functions); verification command collects no coverage.
- Lint warnings (21) are pre-existing; `type-check`, `format:check`, and the 695-test unit suite are green. The only red stage is e2e, on the two specs above.
- Recommended routing: a small Phase 1 follow-up for `degradeQuery` retry behaviour (+ unit coverage for the retry-disabled path), then re-dispatch Phase 3 verification (attempt budget: 1 of 3 exact-chain attempts used; 1 investigative e2e-only run logged above).

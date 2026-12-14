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

## Rework attempt 1

Ruled by the primary an in-contract defect (FR-1 helper must resolve to the fallback promptly; spec edge case "dummy URL must fail fast") and authorized as the smallest necessary deviation outside Phase 3 Touches. Dummy Convex URL unchanged (`http://127.0.0.1:9`).

### Fix

- **`src/lib/convex/degrade-query.ts`**: `ensureQueryData` is now called with `{ ...options, retry: false }`, merged over the caller's options so a caller-supplied retry cannot reintroduce the backoff delay. Doc comment updated: loaders must degrade promptly instead of burning TanStack's default retry backoff (~1s+2s+4s) before the fallback is seeded. Happy path unchanged — a successful first attempt behaves exactly as before.
- **Regression coverage** (`src/routes/__tests__/loader-degradation.test.tsx`): new test under a default `QueryClient` (real default retry policy) where the caller passes `retry: 3` and the `queryFn` rejects. It proves single-attempt degradation: `queryFn` call count == 1, result `{ degraded: true }`, fallback seeded in cache. Targeted run `pnpm exec vitest run src/routes/__tests__/loader-degradation.test.tsx` → **14 passed (14)**.
- **Home suspense (item 3) — left untouched, deliberately.** The e2e specs assert only static streamed shell on `/` (URL, `main`, hero h1 rendered outside the suspense sections, header links). Home section suspense queries render behind skeletons / `HomeSectionErrorBoundary` and their empty-state timing is not asserted, so forcing `retry: false` there is unnecessary for the failing specs and would expand scope beyond the authorized deviation. Router `QueryClient` global defaults, admin routes, e2e specs, and Playwright timeouts were not touched.
- Code commit: `2d52bb5bee45b792ffd00ddf78c6027fcb23e4c1` (`fix(convex): force single-attempt degradation in degradeQuery loaders`).

### Verification — rework attempt 1, run 1 of 2 — exit 1

Exact command (foreground), with `VITE_CONVEX_URL` verified `UNSET` in the shell env beforehand (no `.env.local` in the worktree): `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`

- `pnpm type-check`: passed.
- `pnpm lint`: passed with the same pre-existing warnings — chain continued.
- `pnpm format:check`: passed.
- `pnpm test`: passed (full unit suite, including the new regression test).
- `pnpm test:e2e`: **4 passed, 2 failed (32.7s)**, exit 1 — the same two specs as attempt 1:
  - `e2e/navigation.spec.ts`: Projects h1 not visible within 5000ms; error-context `main` still `BOOTING_SYSTEM...` (router pending component during client-side navigation).
  - `e2e/public-pages.spec.ts` (about): ProfileSection h1 not visible within 5000ms; error-context `main` contains only the `Experience`/`Education` skeleton h2s, no ProfileSection h1.

Run 2 of the rework budget was **not** burned: the failure is deterministic and identical across three independent runs (attempt 1, the port-59998 investigative run, and this rework run), and no further change is authorized inside this rework's deviation list. Per instructions, stopping here rather than raising timeouts or weakening specs.

### Updated mechanism assessment

The fix is unit-proven (exactly one query attempt before degradation), yet the real build/browser still does not resolve the seeded fallbacks within 5s. Additional source checks this attempt:

- The installed Convex HTTP client (`node_modules/convex/dist/esm/browser/http_client.js`) has **no internal fetch retry**: `getTimestampInner`/`queryInner` are single `fetch` calls, so a bad-port/closed-port failure rejects immediately server-side.
- `playwright.config.ts` webServer runs `pnpm build && node .output/server/index.mjs` with `reuseExistingServer: false`, so the rebuilt fix was genuinely exercised.

The remaining delay therefore sits outside TanStack's retry layer — most plausibly the client-side Convex query path (`convexClient.query` over the websocket watch, which may stay pending while reconnecting instead of rejecting) and/or how loader-seeded SSR data resolves suspense boundaries after hydration/streaming in the real build. This needs a primary ruling on a further deviation (e.g. a bounded wait/timeout race in `degradeQuery` or the client queryFn) before another verification attempt; it is not covered by rework items (1)/(3).

### Rework files changed

Committed in `2d52bb5bee45b792ffd00ddf78c6027fcb23e4c1`:

- `src/lib/convex/degrade-query.ts` — forced `retry: false` + doc comment (deviation, authorized above)
- `src/routes/__tests__/loader-degradation.test.tsx` — single-attempt regression test

This section is committed separately afterwards (evidence-only commit), per the two-commit structure. Phase 3 status remains **failed** unless/until the full exact chain exits 0.

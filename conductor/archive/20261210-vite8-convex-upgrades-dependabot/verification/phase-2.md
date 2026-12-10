# Phase 2 Verification — Vite 8 and TanStack Start stack

- Track: `20261210-vite8-convex-upgrades-dependabot` — Plan Vite 8 / Convex upgrades and add dependency-update automation
- Phase: 2 — Vite 8 and TanStack Start stack (P2.T1–P2.T3)
- Date: 2026-12-10 20:41 +11:00
- Branch: `t3/vite8-convex-upgrades-dependabot`
- Phase base: `9094438de4050b1161ebdeaecf4dbb70d7b5b1dd` (Phase 1 verified)
- Code commit: `6741803398dab052b29e92447ce0bacf5cc42a52` (`feat(deps): upgrade to Vite 8 and TanStack Start 1.170 stack`); this evidence file is committed on top of it.
- Result: **verified** — Vite ^8.4.2 with `@tanstack/react-start` 1.170.1 on one coherent exact-pinned snapshot; full gate + Docker build green (exact chain run twice, both exit 0); SSR smoke all 200.

## Commands

| Layer | Command | Exit | Summary |
|---|---|---:|---|
| Inventory | `pnpm outdated` | 1 | Expected update list (vite 7.3.8→8.4.2, TanStack family, plugin-react 6.3.1 major, nitro rc, Phase 3 convex set). |
| Inventory | `pnpm view …` registry queries (see P2.T1) | 0 | Latest stable/dist-tags + dependencies/peerDependencies/engines for the whole family. |
| Bump trial | `pnpm type-check` (attempt 1) | 1 | 3 errors, all `Type 'unknown' is not assignable to type 'Error & { digest?: … }'` at `src/router.tsx:50`, `src/routes/blog.$slug.tsx:29`, `src/routes/projects.$slug.tsx:39` — new router types `errorComponent` props as `unknown`. |
| Adaptation | Edit `src/components/ui/error-fallback.tsx` | — | Prop widened to `unknown`; message/digest normalized inside the component (Error instance → `message`; string → itself; `digest` only when string). |
| Bump trial | `pnpm type-check` (attempt 2) | 0 | Clean. |
| Bump trial | `pnpm build` (attempt 1) | 1 | New router-generator rejects `createFileRoute("/feed.xml" as any)`: "expected route id to be a string literal or plain template literal" (both XML routes). 1929 modules transformed; failed at route-tree plugin. |
| Adaptation | Remove `as any` casts in `src/routes/feed[.]xml.ts`, `src/routes/sitemap[.]xml.ts` (+ stale `biome-ignore` comments) | — | Filenames were already dot-escaped (`feed[.]xml.ts`); plain string literals now type-check and generate paths `/feed.xml`, `/sitemap.xml`. |
| Bump trial | `pnpm build` (attempt 2) | 0 | Client + SSR + nitro environments built under Vite 8.4.2 (`vite v8.4.2 building …`), `.output/server/index.mjs` emitted. |
| Verification (exact Phase 2 chain, run 1) | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .` | 0 | All stages pass; Docker image `sha256:3460084d0ee772a5b52486b1d516abff8fdc814e4f9d8f3dd7e315daaa157c95`. Biome reported 23 warnings (21 pre-existing + 2 now-stale suppressions in the XML routes). |
| Cleanup | Remove stale `biome-ignore` comments in both XML routes | — | Suppressions unread after cast removal; verified by lint warnings dropping to 21. |
| Verification (exact chain, run 2 — final) | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .` | 0 | `Test Files 62 passed (62)`, `Tests 310 passed (310)`, Duration 109.08s; Docker image `sha256:1cd9fff4194dd53c9147d13d2199185db2b63b1885eb26451d5ea4b9610ef611`. Biome schema-version info (2.6.2 vs CLI 2.6.10) and 21 warnings are pre-existing, non-failing. |
| Info | `pnpm peers check` | — | Unmet peers only: `srvx` (crossws wants ≥0.11.5, have 0.9.8), `typescript` (tsconfck wants ^5, have 7.0.2; pre-existing), `vite` (nitro alpha wants ^7, have 8.4.2; see nitro note). None block install/build. |
| SSR smoke build | `$env:VITE_CONVEX_URL="https://api.ansyar.dev"; pnpm build` | 0 | Build-time env required because `src/lib/convex/client.ts` reads `import.meta.env.VITE_CONVEX_URL` (same mechanism as Docker build-arg `ARG VITE_CONVEX_URL`). Production default URL taken from the XML handlers' hardcoded fallback. |
| SSR smoke | `PORT=4317 node .output/server/index.mjs` + HTTP GETs (below), then stopped | — | Server stopped afterwards; port 4317 listener count verified 0. |

No contention retries were needed: neither chain run showed EBUSY/worker-timeout symptoms.

## Acceptance

| AC | Criterion | Status | Evidence |
|---|---|---|---|
| AC-3 | Vite ^8 with react-start ≥1.169 on one coherent `@tanstack/*` snapshot | Pass | vite ^8.4.2, react-start 1.170.1, exact-pinned siblings (P2.T1 table); `pnpm build` emits with `vite v8.4.2`. |
| AC-4 | Full gate + Docker build green on the new stack | Pass | Exact Phase 2 chain exit 0 twice (310 tests, Docker image written). |
| AC-7 (partial) | No runtime/SSR regression on built server | Pass (partial: smoke-level) | SSR smoke: `/`, `/health`, `/feed.xml`, `/sitemap.xml` all HTTP 200 with expected content types. |

## P2.T1 inventory

### Target snapshot (npm registry is source of truth)

| Package | Before | After | Pin style | Source (`pnpm view`) |
|---|---|---|---|---|
| `vite` | ^7.3.8 | ^8.4.2 | caret kept | `pnpm view vite dist-tags versions` — latest stable 8.4.2 |
| `@tanstack/react-start` | 1.145.3 | 1.170.1 | exact kept | latest dist-tag 1.170.1 (rc 1.169.6); engines node ≥22.12.0; peer vite ≥8.0.0, react/react-dom ≥18‖≥19 |
| `@tanstack/react-router` | 1.144.0 | 1.171.0 | exact kept | react-start 1.170.1 `dependencies` pins `@tanstack/react-router: 1.171.0` |
| `@tanstack/router-plugin` | 1.145.2 | 1.170.1 | exact kept | react-start dep tree: `start-plugin-core@1.173.1` deps pin `router-plugin: 1.170.1`, peer react-router ^1.171.0 |
| `@tanstack/react-router-devtools` | 1.144.0 | 1.167.5 | exact kept | latest stable 1.167.5; peer react-router ^1.171.0, router-core ^1.172.0 |
| `@tanstack/react-router-ssr-query` | 1.144.0 | 1.167.3 | exact kept | latest stable 1.167.3; peer react-router ≥1.170.33 |
| `@tanstack/react-devtools` | ^0.7.11 | ^0.10.15 | caret kept | latest stable 0.10.15 (peer react only; aligned with devtools-vite) |
| `@tanstack/devtools-vite` | ^0.3.12 | ^0.8.7 | caret kept | 0.3.12 peer vite ^6‖^7 (incompatible with Vite 8); 0.8.7 peer includes ^8.0.0 |

Transitive pins arrive via react-start's own dependency list (`start-plugin-core@1.173.1`, `start-server-core@1.169.46`, `start-client-core@1.170.40`, `react-start-client@1.168.46`, `react-start-server@1.167.53`, `router-utils@1.163.0`), and react-router 1.171.0 pins `router-core@1.172.0` / `history@1.162.5` — one coherent snapshot by construction.

Kept unchanged (verified compatible, no bump required):

- `@vitejs/plugin-react` ^5.2.0 — peer includes vite ^8.0.0; build green under Vite 8. (6.3.1 exists but not required.)
- `@tailwindcss/vite` ^4.3.5 — peer includes ^8.0.0.
- `vite-tsconfig-paths` ^6.1.1 — peer `*` (latest stable is 6.1.1).
- `vitest` 5.1.2 — peer includes vite ^8.0.0.
- `nitro` 3.0.1-alpha.1 exact — see nitro disposition below.

Registry queries used: `pnpm view <pkg> dist-tags|versions|dependencies|peerDependencies|engines|exports --json` for vite, `@tanstack/react-start` (1.170.1, 1.169.6), `@tanstack/react-router` (1.171.0), `@tanstack/router-plugin` (1.170.1), `@tanstack/react-router-devtools`, `@tanstack/react-router-ssr-query`, `@tanstack/devtools-vite` (0.3.12, 0.8.7), `@tanstack/react-devtools` (0.7.11, 0.10.15), `@vitejs/plugin-react` (5.2.0, 6.3.1), `@tailwindcss/vite`, `vite-tsconfig-paths`, `vitest`, `nitro` (3.0.1-alpha.1, 3.0.261103-rc), `@tanstack/start-server-core@1.169.46`, `@tanstack/start-plugin-core@1.173.1`; plus `pnpm outdated`.

### Node ≥22.12 gates

| Location | Value | Gate |
|---|---|---|
| `@tanstack/react-start@1.170.1` engines | node ≥22.12.0 | requirement |
| `.github/workflows/deploy.yml` test+deploy jobs | `node-version: 24` | satisfied |
| `docker/Dockerfile` | `node:24-alpine` | satisfied |
| `.nvmrc` | 24 | satisfied |
| Local (this run) | node v24.22.2, pnpm 12.4.1 | satisfied |

### Removed-API grep (`src/`, `convex/`, config)

| Pattern | Matches |
|---|---|
| `useSession` | 0 |
| `.inputValidator()` | 0 |
| `@tanstack/nitro-v2-vite-plugin` | 0 |
| `createServerFn` (smoke-route identification) | 0 in `src/` — no server functions exist; server-backed routes are the `server.handlers` routes `/feed.xml` + `/sitemap.xml` and the SSR-rendered `/health` |

New-API adaptations actually required by the bump (both in `src/`, within touches):

1. `errorComponent` props now typed `error: unknown` → `ErrorFallback` accepts `unknown` and normalizes.
2. Router generator requires literal route ids → XML routes dropped `as any` casts (dot-escaped filenames already produce `/feed.xml` / `/sitemap.xml`).

### Nitro disposition

Kept `nitro@3.0.1-alpha.1` exact. Rationale: the brief's rc-trial trigger ("requires nitro rc to build") is not met — the full build (client + SSR + nitro environments) and SSR smoke pass under Vite 8 with the alpha. Phase 1's rc failure (`cssstyle` parse error) was under the old Vite 7 stack and is superseded by this evidence, but swapping a working pin for an rc is unwarranted risk. Known residual: `pnpm peers check` flags nitro alpha's `vite ^7` peer against installed 8.4.2 (non-blocking; install/build/smoke all succeed).

## SSR smoke

Server: `node .output/server/index.mjs` on port **4317**, built with `VITE_CONVEX_URL=https://api.ansyar.dev` inlined (build-arg mechanism identical to Docker). No `createServerFn` exists in `src/`, so the server-handler route used is `/feed.xml`; `/sitemap.xml` also exercised. Server stopped after requests (listener PID killed; port 4317 verified free).

| URL | Status | Content-Type | Notes |
|---|---:|---|---|
| `GET http://127.0.0.1:4317/` | 200 | `text/html; charset=utf-8` | SSR root, 74,040 bytes |
| `GET http://127.0.0.1:4317/health` | 200 | `text/html; charset=utf-8` | SSR health route, 11,550 bytes |
| `GET http://127.0.0.1:4317/feed.xml` | 200 | `application/rss+xml; charset=utf-8` | Server handler queries Convex; RSS head verified, 3,326 bytes |
| `GET http://127.0.0.1:4317/sitemap.xml` | 200 | `application/xml` | Server handler; urlset head verified, 2,793 bytes |

Failed smoke attempts recorded for honesty: without build-time `VITE_CONVEX_URL` all routes returned 500 (`Missing VITE_CONVEX_URL environment variable` from `src/lib/convex/client.ts`); one attempt also hit `EADDRINUSE` from a leftover first-attempt listener (identified by TCP listener PID and killed before the successful run).

## Deviations

- None outside Phase 2 touches. `src/routeTree.gen.ts` was regenerated by the new router generator during build (within `src/`).
- No `convex/` changes (read-only grep only, per brief). No edits to `vite.config.ts` were required — Vite 8/Rolldown handled the existing config (plugin order devtools → nitro+start → tsconfig-paths → tailwind → react) unchanged; new-generator warnings about `src/routes/__tests__/*` files not exporting a Route are informational and pre-existing in substance.
- Smoke used a smoke-only rebuild with `VITE_CONVEX_URL` inlined from the handlers' public fallback; this does not modify any committed file (`.output/` is ignored).

## Notes

- Lockfile churn is expected (1691 lines): Vite 8 ships Rolldown (`rolldown@1.4.0` in build output) and the TanStack internals moved several minor lines.
- Build warnings retained (non-failing, pre-existing in substance): chunk-size >500 kB, `INEFFECTIVE_DYNAMIC_IMPORT` for `markdown-content.tsx`, router-generator `__tests__` notices.
- Biome 21 warnings + schema-version info are pre-existing (Phase 1 baseline), unchanged by this phase except the 2 stale suppressions removed.
- Remaining for later phases: `convex`/`convex-test`/`@convex-dev/auth` majors (Phase 3); dependabot grouping PR (Phase 4); optional nitro rc adoption and `@vitejs/plugin-react` 6.x as future in-range/major follow-ups.

## Independent re-verification

- Date: 2026-12-10 20:46 +11:00
- Verifier head at start: `99dd246900ca54aba71f694c01e301db8f735c65` (evidence on code commit `6741803398dab052b29e92447ce0bacf5cc42a52`), branch `t3/vite8-convex-upgrades-dependabot`, phase base `9094438de4050b1161ebdeaecf4dbb70d7b5b1dd`.
- Diff inspected: `git diff 9094438de4050b1161ebdeaecf4dbb70d7b5b1dd HEAD --stat` — 7 files (`package.json`, `pnpm-lock.yaml`, `src/components/ui/error-fallback.tsx`, `src/routeTree.gen.ts`, `src/routes/feed[.]xml.ts`, `src/routes/sitemap[.]xml.ts`, this evidence file), all within Phase 2 touches. `package.json` confirms vite `^8.4.2`, `@tanstack/react-start` `1.170.1` (≥1.169, exact-pinned) with coherent exact-pinned siblings (router `1.171.0`, router-plugin `1.170.1`, router-devtools `1.167.5`, router-ssr-query `1.167.3`); `convex/` diff is empty (0 lines).
- Exact command (foreground, synchronous): `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .`
- Attempts: 1 (no retries; no EBUSY/worker-timeout contention observed).
- Exit codes: chain exit `0` (`CHAIN_EXIT:0`); smoke rebuild exit `0` (`SMOKE_BUILD_EXIT:0`).
- Tests: `Test Files 62 passed (62)`, `Tests 310 passed (310)`, Duration 56.22s. Lint/format: 21 pre-existing warnings + Biome schema-version info (2.6.2 vs CLI 2.6.10), non-failing, consistent with implementer evidence.
- Docker image: `sha256:19d5eb735284af1e657e7cc223a42dc7b9bc1107bf7e7f642a4e97f7ad7e3420` (writing image / done in build output).
- SSR smoke (port 4318): rebuilt with `$env:VITE_CONVEX_URL="https://api.ansyar.dev"; pnpm build` (exit 0), booted `PORT=4318 node .output/server/index.mjs` (port verified free before boot). `GET /` → 200, `text/html; charset=utf-8`, 74,040 bytes. `GET /feed.xml` → 200, `application/rss+xml; charset=utf-8`, 3,326 bytes. Server stopped afterwards: the launcher process exited but its child listener (PID 61340, parent 65568, same `.output/server/index.mjs` command line) was identified and killed; port 4318 then verified FREE.
- Verdict: **pass** — diff within Phase 2 touches with vite ^8.4.2 / react-start 1.170.1 exact-pinned stack and no `convex/` changes; the exact Phase 2 chain exits 0 on the first attempt with 310 tests passing and a Docker image written; SSR smoke returns 200 for `/` and `/feed.xml` on a build with build-time `VITE_CONVEX_URL`. No code edits were made by the verifier (only this evidence section; `.output/` is ignored build output).

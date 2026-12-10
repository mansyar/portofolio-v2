# Integrated Verification — Vite 8 / Convex upgrades and Dependabot

- **Track:** 20261210-vite8-convex-upgrades-dependabot — Plan Vite 8 / Convex upgrades and add dependency-update automation
- **Date:** 2026-12-10
- **Branch:** `t3/vite8-convex-upgrades-dependabot`
- **Head under test:** `c5b04d993e7f01fcc9e7002f1a30e415c4b124b5` (plan-state commit atop code head `d79f62c`)
- **Result:** **pass** — exact chain exit 0 on attempt 1, coverage gate exit 0, SSR smoke 200/200, no unexplained outdated entries. No code edits, no deploy, no `convex deploy`, no push by this verifier (only this file).

## Commands

| Layer | Command | Exit | Summary |
|---|---|---:|---|
| exact chain (attempt 1) | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .` | 0 | type-check clean; lint/format:check pass, 206 files, 21 pre-existing warnings + 1 Biome schema-version info (2.6.2 vs CLI 2.6.10); tests `Test Files 62 passed (62)`, `Tests 310 passed (310)`, Duration 38.40s; host `pnpm build` pass (Vite 8.4.2 client + SSR + Nitro); Docker build pass, image `sha256:a72af7585bd9d7f6711245cf5fd7fb3b580fdc0cd40514fbdf2692754ccfa4e2` (frozen install + in-container build green). No EBUSY/worker-timeout contention; no retries needed. |
| coverage gate | `pnpm test:coverage` (CI command from `package.json` scripts) | 0 | `Test Files 62 passed (62)`, `Tests 310 passed (310)`, Duration 39.92s. Numbers below. |
| SSR smoke build | `$env:VITE_CONVEX_URL="https://api.ansyar.dev"; pnpm build` | 0 | Build-time env inlined (same mechanism as Docker build-arg); `.output/server/index.mjs` emitted. |
| SSR smoke | `PORT=4319 node .output/server/index.mjs` + HTTP GETs, then stopped | — | See SSR smoke section; port 4319 verified free before (0 listeners) and after (0 listeners). |
| outdated snapshot | `pnpm outdated` | 1 | Exit 1 is pnpm's "outdated entries exist" signal (expected). 11 rows, all explained — see below. |
| artifact spot-checks | file / `package.json` / `conductor/tech-stack.md` inspection | 0 | `.github/dependabot.yml` exists; `vite` `^8.4.2`, `@tanstack/react-start` `1.170.1` exact, `convex` `1.51.2` exact; tech-stack modernization rows for Vite 8 and Convex present (lines 166–167). |

## Coverage gate

From `pnpm test:coverage` (ratchet thresholds in `vite.config.ts`: **lines 40 / functions 30**):

| Metric | Result | Threshold | Verdict |
| --- | --- | ---: | --- |
| Lines | **50.51%** (1431/2833) | 40 | pass |
| Functions | **36.47%** (286/784) | 30 | pass |
| Statements | 49.93% (1520/3044) | — | info |
| Branches | 49.19% (949/1929) | — | info |

Exit code **0**. Identical numbers to the Phase 3 evidence.

## SSR smoke

Server: `node .output/server/index.mjs` on port **4319**, built with `VITE_CONVEX_URL=https://api.ansyar.dev` inlined. Port verified free before boot (0 listeners); launcher PID 60948, actual listener PID 69808 (child listener, identified via TCP listener and killed); port verified free after shutdown (0 listeners).

| URL | Status | Content-Type | Notes |
| --- | ---: | --- | --- |
| `GET http://127.0.0.1:4319/` | 200 | `text/html; charset=utf-8` | SSR root, 74,040 bytes |
| `GET http://127.0.0.1:4319/feed.xml` | 200 | `application/rss+xml; charset=utf-8` | Server-handler RSS route, 3,326 bytes |

Byte lengths match the Phase 2 smoke exactly.

## Final `pnpm outdated` snapshot (exit 1, 11 rows)

No in-range patch/minor remains: every row is a major, a 0.x caret-blocked line, a pre-release, or a deliberately rejected major. Grouped:

- **Pre-release kept (evaluated, rejected):** `nitro` 3.0.1-alpha.1 → 3.0.261103-rc. Phase 1 rc trial failed `pnpm build` (`cssstyle` parse error in the nitro environment stage); Phase 2 confirmed the alpha builds/smoke-passes under Vite 8, so alpha stays.
- **0.x caret-blocked (deliberate range change required):** `sharp` 0.34.5 → 0.35.6 (`^0.34.5` excludes 0.35.x).
- **Post-track major, deliberately not adopted:** `@convex-dev/auth` 0.0.100 → 2.1.0. Phase 3 trialled 2.1.0 and rejected it: it removes `convexAuth`/`authTables`/`Password` APIs this codebase uses; the compatible `v1-latest` line (0.0.100) was adopted instead.
- **Majors deferred to individual Dependabot PRs:** `@testing-library/jest-dom` 6.10.0 → 8.0.0, `@types/node` 22.20.7 → 26.6.11, `@vitejs/plugin-react` 5.2.0 → 6.3.1 (verified compatible at 5.2.0 under Vite 8 in Phase 2; 6.x not required), `isomorphic-dompurify` 2.36.0 → 4.10.0, `jsdom` 27.4.0 → 31.0.1, `lucide-react` 0.561.0 → 1.89.0, `marked` 16.4.2 → 18.4.1, `web-vitals` 5.3.0 → 6.2.3.

**Comparison against the Phase 1 post-sweep remainder list (22 rows):** 11 rows were resolved by Phases 2–3 (`vite`, `@tanstack/react-start`, `@tanstack/react-router`, `@tanstack/react-router-devtools`, `@tanstack/react-router-ssr-query`, `@tanstack/router-plugin`, `convex`, `convex-test`, `@auth/core`, `@tanstack/devtools-vite`, `@tanstack/react-devtools`), and the other 11 are exactly the rows above (`@convex-dev/auth` now standing at the adopted 0.0.100 instead of 0.0.90). **Nothing new or unexplained.**

## Acceptance criteria (per-AC verdicts)

| AC | Criterion | Phase evidence | This integrated run | Verdict |
|---|---|---|---|---|
| AC-1 | `.github/dependabot.yml` present and valid (weekly, grouped minor/patch, individual majors, PR limit, no auto-merge) | Phase 1: file created `c7d0e99`, YAML parsed, npm at `/`, weekly Mon 06:00, limit 5, `minor-and-patch` group, no auto-merge — met | File re-inspected this run: exists, same content (npm `/`, weekly Monday 06:00, `open-pull-requests-limit: 5`, minor+patch group only, no auto-merge key) | **pass** |
| AC-2 | Post-sweep `pnpm outdated` shows no in-range patch/minor (remainders justified); nitro disposition recorded | Phase 1: zero in-range remainders post-sweep, 22 remainders justified; nitro rc rejected on build failure, alpha kept — met (independent re-verification then passed the chain) | Final snapshot above: 11 rows, all justified, none in-range, nothing new; nitro alpha pin confirmed in `package.json` (`3.0.1-alpha.1` exact) | **pass** |
| AC-3 | `package.json` shows vite ^8.x and `@tanstack/react-start` ≥1.169 on one coherent snapshot | Phase 2: vite ^8.4.2, react-start 1.170.1 exact with coherent exact-pinned siblings (router 1.171.0, router-plugin 1.170.1, devtools 1.167.5, ssr-query 1.167.3) — pass | Spot-checked: `vite` `^8.4.2`, `@tanstack/react-start` `1.170.1` exact in `package.json`; full build this run emits under `vite v8.4.2` | **pass** |
| AC-4 | Vite 8 phase: full gate green incl. `docker build` and built-server smoke (`GET /` 200) | Phase 2: exact chain exit 0 twice, Docker green, smoke `/` + `/feed.xml` 200 — pass | Exact chain (incl. `pnpm build` + `docker build`) exit 0 attempt 1 this run; smoke `GET /` 200 on port 4319 | **pass** |
| AC-5 | `convex` at latest compatible 1.x, companions aligned; full gate green incl. Docker build | Phase 3: `convex` 1.51.2 exact, `@convex-dev/auth` ^0.0.100, `convex-test` 0.0.76 exact, `@auth/core` ^0.41.3; chain + coverage exit 0 — met (client side) | Spot-checked `convex` `1.51.2` exact; chain + coverage exit 0 this run with the same versions. Live backend compatibility remains out-of-track (see below) | **pass (client side)** |
| AC-6 | `tech-stack.md` modernization section reflects post-upgrade versions, dependabot policy, backend bump runbook (backup first) | Phase 3: section updated (Vite 8.4.2 / react-start 1.170.1 done; convex 1.51.2 client done, backend owner-runbook pending) and runbook written — met | Rows 166–167 re-inspected: Vite 8 + Convex rows present with versions and runbook pointer. Note: row 168 still says Dependabot is "Tracked, pending … not yet landed at Phase 3" although `.github/dependabot.yml` landed in Phase 1 — stale wording already flagged by the Phase 3 verifier for later doc-sync; recorded here as a note, not a verdict failure | **pass (with note)** |
| AC-7 | Every phase exits full verification at 0 or stops blocked with evidence — no silent partial upgrade | Phases 1–3 each independently re-verified pass (Phase 1's implementer contention failures superseded by independent pass; Phase 3 auth-2.1.0 trial failure documented and rejected, not shipped) | This run: exact chain exit 0 attempt 1, coverage exit 0, smoke 200/200 — no phase left partial | **pass** |

## Out-of-track items (explicitly not done by this track/run)

- **Live Coolify backend bump = owner runbook, not done by the track.** The self-hosted `convex-backend` image bump to the 1.51.2-matching release, `convex deploy` against production, and the live smoke checks (Password sign-in, websocket subscriptions, storage) are owner-operated post-merge steps sequenced in the Phase 3 runbook (backup/export first → bump backend image only → deploy functions → smoke → ship app → rollback path). This verification ran no deploy, no `convex deploy`, and no Coolify changes, by design. Client-side evidence (type-check against 1.51.2 typings, 310 tests incl. `convex-test`-backed function tests, build + Docker) is the in-track compatibility proof; it cannot prove live client↔backend compatibility against the still-pre-bump backend.
- **Auth 2.x migration** (`@convex-dev/auth` 2.1.0) — a product/code change beyond the minimal-fallout scope; rejected in Phase 3, deferred.
- **Remaining majors** (the 11 outdated rows above) — deferred to individual Dependabot PRs / future deliberate range changes; Dependabot itself is proposals-only with no auto-merge.
- **Nitro rc adoption and `@vitejs/plugin-react` 6.x** — future follow-ups; neither is required for the current stack to build and serve.

## Deviations / notes

- Only this evidence file was written by the verifier (`verification/integrated.md`); `.output/` and coverage output are ignored build artifacts. No code edits, no deploy, no `convex deploy`, no push.
- Pre-existing, non-failing diagnostics unchanged from earlier phases: Biome 21 warnings + schema-version info (2.6.2 vs CLI 2.6.10), `vite-tsconfig-paths` deprecation notice, Vitest `deps.optimizer.web` deprecation, chunk-size and ineffective-dynamic-import build warnings, router-generator `__tests__` route notices.
- AC-6 note: `conductor/tech-stack.md` row 168 Dependabot wording ("Tracked, pending … not yet landed at Phase 3") is stale now that `.github/dependabot.yml` exists; wording correction is a later doc-sync item (already flagged in Phase 3 re-verification). The modernization section itself is updated for the Vite 8 and Convex rows, which is what AC-6 spot-checks.
- Chain was attempted once: no EBUSY/worker-timeout contention was observed this run, so the ≤2-extra-retry allowance was not used.

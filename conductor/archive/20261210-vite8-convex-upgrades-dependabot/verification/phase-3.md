# Phase 3 Verification — Convex bump, backend runbook, and docs

- Track: `20261210-vite8-convex-upgrades-dependabot`
- Phase: 3 — Convex client bump + compat verification + Coolify runbook + tech-stack modernization update
- Date: 2026-12-10
- Branch: `t3/vite8-convex-upgrades-dependabot`
- Base: `b0a548de52515e6c38ae7889c9f412393f13f800`
- Head at verification: `82b475a` (P3.T1) + docs commits below; evidence commit contains this file
- Result: **verified** (client-side). No production deploy, no `convex deploy`, no Coolify changes in this phase.

## Commands

Exact Phase 3 verification (brief), run synchronously in foreground:

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .` → **exit 0**

| Step | Result | Notes |
| --- | --- | --- |
| `pnpm type-check` | pass (0) | No `convex/_generated` regeneration needed; no `src/` or `convex/` code fallout at the adopted versions. |
| `pnpm lint` | pass (0) | 21 pre-existing warnings, 1 Biome schema-version info (`biome.json` 2.6.2 vs CLI 2.6.10); unchanged by this phase. |
| `pnpm format:check` | pass (0) | 206 files checked. |
| `pnpm test` | pass (0) | Test Files 62 passed (62); Tests 310 passed (310); Duration 64.48s. |
| `pnpm build` | pass (0) | Vite 8.4.2 client + SSR + Nitro build; pre-existing chunk-size / ineffective-dynamic-import warnings only. |
| `docker build -f docker/Dockerfile .` | pass (0) | Image builds; frozen install inside Docker resolves `convex@1.51.2`, `@convex-dev/auth@0.0.100`, `convex-test@0.0.76`. |
| `pnpm test:coverage` (CI gate, separate foreground run) | pass (0) | See below. |
| `pnpm peers check` (diagnostic) | exit 1, pre-existing only | Unmet: `srvx` (crossws), `typescript` (tsconfck), `vite` (nitro alpha wants ^7, installed 8.4.2). No Convex-related unmet peers. |

### Coverage gate

From `pnpm test:coverage` (thresholds enforced by `vite.config.ts`: **lines 40 / functions 30**, per `conductor/workflow.md`):

| Metric | Result | Threshold | Verdict |
| --- | --- | ---: | --- |
| Lines | **50.51%** (1431/2833) | 40 | pass |
| Functions | **36.47%** (286/784) | 30 | pass |
| Statements | 49.93% (1520/3044) | — | info |
| Branches | 49.19% (949/1929) | — | info |

## Acceptance

| AC | Requirement | Evidence | Verdict |
| --- | --- | --- | --- |
| AC-5 | `convex` at latest compatible 1.x with companions aligned; full gate green including Docker build | Bump table below; exact chain exit 0 incl. `docker build`; coverage gate exit 0 | **Met (client side)** — live backend compatibility is explicitly out-of-track (see limits + runbook) |
| AC-6 | `tech-stack.md` modernization section reflects post-upgrade versions, dependabot policy, backend bump runbook (backup first) | `conductor/tech-stack.md` Planned Modernization section updated (Vite 8.4.2 / react-start 1.170.1 done; convex 1.51.2 client done, backend owner-runbook pending; nitro alpha disposition; Dependabot tracked-not-landed Phase 4); runbook in this file | **Met** |
| AC-7 | Every phase exits full verification at 0 or stops blocked with evidence | Exact chain + coverage both exit 0 in foreground; auth 2.1.0 trial failure documented and rejected (below), not silently shipped | **Met** |

## Convex bump table

Registry queried 2026-12-10 via `pnpm view` (source of truth). Declaration styles preserved from the pre-phase `package.json` (`convex` exact, `convex-test` exact, `@convex-dev/auth` / `@convex-dev/react-query` / `@auth/core` caret).

| Package | Was | Now | Compatibility source |
| --- | --- | --- | --- |
| `convex` | 1.31.2 (exact) | **1.51.2** (exact) | `pnpm view convex dist-tags` → latest `1.51.2`; engines Node `>=22` (repo Node 24), React 19 compatible |
| `@convex-dev/auth` | ^0.0.90 | **^0.0.100** | `v1-latest` dist-tag `0.0.100`; peers `convex ^1.17.0`, `@auth/core ^0.41.1`, React 19. 0.0.90 carries deprecation warnings (GHSA-c3rg-jwq9-3233, GHSA-hmvv-g278-4x95, GHSA-8294-qrgq-r2pw, GHSA-v5f6-vr9p-5pr6, GHSA-2rvq-qw9x-f762, GHSA-m367-7cq4-92jj) advising upgrade to 0.0.100+ |
| `@convex-dev/react-query` | ^0.1.0 | **^0.1.0** (unchanged) | Already latest (`0.1.0`); peers `convex ^1.29.3`, `@tanstack/react-query ^5.0.0` |
| `convex-test` | 0.0.41 (exact) | **0.0.76** (exact) | Latest `0.0.76`; peers `convex ^1.46.0` |
| `@auth/core` | ^0.37.4 | **^0.41.3** | Required peer of `@convex-dev/auth@0.0.100` (`^0.41.1`) |

Side effects in lockfile: convex 1.51.2 pulls `esbuild 0.27.0` and `ws 8.23.1`. `pnpm install` also added `minimumReleaseAgeExclude` entries (`convex@1.51.2`, `@convex-dev/auth@0.0.100`) to `pnpm-workspace.yaml` — retained so frozen installs (Dockerfile copies this file) can resolve the fresh releases; recorded as a deviation below.

### Rejected: `@convex-dev/auth@2.1.0` (registry `latest`)

Trialled first; `pnpm type-check` failed (exit 1). 2.1.0 removes APIs this codebase uses: no `convexAuth` / `authTables` exports from `@convex-dev/auth/server`, no `@convex-dev/auth/providers/Password`, `ConvexAuthProvider` requires an `api` prop, and `useAuthActions` no longer exposes `signIn` as used. Current usages: `convex/auth.ts` (`convexAuth`, `Password`), `convex/schema.ts` (`authTables`), `src/router.tsx` (`ConvexAuthProvider`), `src/hooks/use-auth.ts` (`signIn`/`signOut`). Migrating to the 2.x auth API is a product/code change beyond Phase 3's minimal-fallout scope, so the compatible `v1-latest` line (0.0.100) was adopted instead. **No `src/` or `convex/` fallout was needed at the adopted versions** — type-check passes unmodified.

## Compatibility evidence and in-track limits

What in-track verification **proves**:

- Type-check compiles the app and `convex/` against the installed client typings and the checked-in generated `_generated` API (no regeneration was required or possible in-track: `convex codegen` needs a deployment config).
- The full Vitest suite (310 tests) passes, including `convex-test`-backed function tests running `convex/` code against the new client library locally.
- Production build and Docker image build succeed with the new versions (frozen lockfile), so bundling/SSR/Nitro paths are unaffected.

What it **cannot prove** (explicit limit):

- Live client↔backend compatibility against the self-hosted Coolify backend still on its pre-bump image. Function deployment (`convex deploy` against `CONVEX_SELF_HOSTED_URL`), live auth flows (Password sign-in), websocket subscriptions, and storage against the real backend are **not** exercised in-track and were **not** run in this phase (hard limit: no deploy, no Coolify changes).
- That gap is covered only by the owner runbook below: bump the backend first, deploy functions, then smoke-check the live paths before considering the upgrade complete.

## Coolify backend bump runbook (owner-operated, post-merge manual exception)

Grounded in this repo's actual deploy path: there is **no** `convex-backend` service defined in `docker/` (`docker/Dockerfile` / `docker/docker-compose.yml` contain only the app) — the backend service lives in Coolify and is owner-managed (`README.md`: Convex self-hosted, Docker + Coolify). CI deploys functions with `pnpm exec convex deploy --cmd 'echo deployed'` using `CONVEX_SELF_HOSTED_URL` / `CONVEX_SELF_HOSTED_ADMIN_KEY` secrets, then triggers the app via Coolify webhook (`.github/workflows/deploy.yml:79-87`); app deploys run on push to `main` only.

Run in this order:

1. **Backup/export first.** Snapshot the Coolify `convex-backend` service/volume and take a Convex data export using the self-hosted admin key (`CONVEX_SELF_HOSTED_ADMIN_KEY`). Record where the backup/export lives and note the current backend image tag/digest (the pre-bump, 1.31.2-era image the old CLI was pinned to match) for rollback. Do not proceed until the backup is verified to exist.
2. **Bump the backend image.** In Coolify, update **only** the `convex-backend` service image to the 1.51.2-matching release and redeploy that service. Leave the app service untouched at this step.
3. **Deploy functions/schema.** From a checkout containing this phase (`convex` 1.51.2), run `pnpm exec convex deploy --cmd 'echo deployed'` with `CONVEX_SELF_HOSTED_URL` / `CONVEX_SELF_HOSTED_ADMIN_KEY` set (same invocation as `.github/workflows/deploy.yml:80-83`). Prefer a staging/self-hosted preview instance first if one exists.
4. **Smoke checks.** Site loads; Password sign-in/out works (`convex/auth.ts`); public queries return data (projects/blog); admin reads work; live-query updates arrive over websocket; backend logs show no `appDefinition`/function errors. Any failure → rollback (step 6), do not debug forward on production data without a backup verified in step 1.
5. **Then ship the app.** Merge to `main`; the normal workflow builds/pushes Docker and triggers the Coolify webhook (`.github/workflows/deploy.yml:62-87`). Verify the deployed app against the bumped backend.
6. **Rollback.** Redeploy the previous backend image tag recorded in step 1; re-run `convex deploy` from the pre-bump commit (client 1.31.2) to restore the previous function set; restore the snapshot/export only if data corruption is suspected (a client/backend version bump alone does not migrate data).

## Deviations

| File | Reason |
| --- | --- |
| `pnpm-workspace.yaml` | Outside the listed Phase 3 touches, but changed automatically by pnpm during install: `minimumReleaseAgeExclude` for `convex@1.51.2` and `@convex-dev/auth@0.0.100` so frozen installs (Dockerfile copies this file) can resolve the fresh releases. Minimal and load-bearing for the Docker build. |
| `package.json` (`@auth/core` ^0.37.4 → ^0.41.3) | A companion alignment required by `@convex-dev/auth@0.0.100`'s peer range (`^0.41.1`); same dependency surface as the brief's companion list. |

No `src/` or `convex/` changes were needed at the adopted versions (zero fallout), so no deviation was taken there.

## Notes

- Declaration styles preserved exactly as found: `convex` exact `1.51.2`, `convex-test` exact `0.0.76`, companions caret.
- `@convex-dev/react-query` needed no change (already at latest `0.1.0`, peer-compatible).
- The backend image bump remains an owner manual step after merge (FR-4); this phase deliberately did not deploy anything.
- Dependabot automation is Phase 4 of this track; `conductor/tech-stack.md` records it as tracked/pending, not landed.

## Independent re-verification

- Date: 2026-12-10
- Verifier: independent (no code fixes, no deploy, no `convex deploy`)
- Branch / head verified: `t3/vite8-convex-upgrades-dependabot` at `c158482` (base `b0a548de52515e6c38ae7889c9f412393f13f800`)
- Diff scope: `git diff b0a548de52515e6c38ae7889c9f412393f13f800 HEAD --stat` = 5 files (`conductor/tech-stack.md`, this verification file, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`). Within the allowed touches plus the two documented deviations (`pnpm-workspace.yaml` `minimumReleaseAgeExclude` for the fresh releases; `@auth/core` peer bump `^0.37.4` → `^0.41.3` in `package.json`). No `src/` or `convex/` changes. `package.json` confirmed: `convex` `1.51.2` exact, `@convex-dev/auth` `^0.0.100`, `@convex-dev/react-query` `^0.1.0`, `convex-test` `0.0.76` exact. Runbook and limits in this file skimmed and consistent with the diff.
- Exact chain (foreground, attempt 1 of max 3; no contention retry needed): `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .` → **exit 0**
  - `pnpm test`: Test Files 62 passed (62); Tests **310 passed (310)**
  - `docker build -f docker/Dockerfile .`: pass; image `sha256:b3356aa0af7abb678962a47b345dee2666e008cb3b4014ea595824b4c1c49ec1`
  - Lint/format: exit 0 with only the pre-existing 21 warnings / 1 Biome schema-version info noted above.
- Coverage gate (separate foreground run): `pnpm test:coverage` → **exit 0**; Lines **50.51%** (1431/2833, threshold 40 — pass), Functions **36.47%** (286/784, threshold 30 — pass). Statements 49.93%, branches 49.19% (info).
- Verdict: **pass** — exact chain and coverage gate both exit 0 on the first attempt with the expected test count and a successful Docker build; diff stays within scope and declaration styles/versions match the brief. This verifies client-side compatibility only; the live backend bump remains the owner-runbook step documented above (not exercised, by design).
- Notes: `conductor/tech-stack.md` Dependabot-row wording is known to be corrected later at doc-sync (per verifier brief) — recorded here as a note only, not a verdict failure. No production deploy and no `convex deploy` were run during re-verification.

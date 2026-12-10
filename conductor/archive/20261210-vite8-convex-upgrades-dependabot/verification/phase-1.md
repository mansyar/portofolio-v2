# Phase 1 Verification — Dependabot configuration and patch/minor sweep

- **Track:** 20261210-vite8-convex-upgrades-dependabot — Plan Vite 8 / Convex upgrades and add dependency-update automation
- **Phase:** 1 — Dependabot configuration and patch/minor sweep
- **Date:** 2026-12-10
- **Branch:** `t3/vite8-convex-upgrades-dependabot`
- **Base commit:** `aa069b791547964c3d1173980986e7652fc06f39`
- **Head commit (code):** `5483e741e390068b96257a70a444bb0314542fac` (this evidence file is committed separately on top)
- **Result:** passed — independent re-verification (see "Independent re-verification" below) superseded the implementer's 3 contention-failed attempts, which remain documented historically below. Originally: failed — the exact verification chain exited 1 on all 3 attempts (initial + 2 retries, the brief's maximum) due to host-level test-stage flakes under multi-agent machine contention (`EBUSY` locked `node_modules` reads, then worker/test timeouts). Every other component passed: type-check, lint, format:check, production build, and the Docker image build. Tests passed 310/310 in the pre-nitro run on the same swept dependency versions. Re-verification of the chain in a less contended environment is expected to pass; no code defect was found.

## Commands

| Layer | Command | Exit | Summary |
|---|---|---|---|
| config | `python -c "import yaml; yaml.safe_load(open('.github/dependabot.yml'))"` | 0 | YAML parses; npm at `/`, weekly Mon 06:00, open-PR limit 5, minor+patch grouped, majors ungrouped (individual), no auto-merge key |
| registry | `pnpm outdated` (pre-sweep) | 1 | In-range set identified (biome, tailwind, tiptap, react-query, resend, jose, vitest, vite 7.3.8, …); `@types/dompurify` deprecated; nitro alpha→rc candidate |
| sweep | `pnpm update` | 0 | In-range bumps applied (see Notes); lockfile + ranges updated |
| sweep | `pnpm remove @types/dompurify` | 0 | Deprecated stub removed; type-check afterwards proves nothing depended on it |
| host gate (pre-nitro) | `pnpm type-check` | 0 | Clean after sweep and stub removal |
| host gate (pre-nitro) | `pnpm lint` | 0 | 21 pre-existing warnings (`noArrayIndexKey`, `useOptionalChain`, `noNonNullAssertion`), 1 info (biome `$schema` 2.6.2 vs CLI 2.6.10) |
| host gate (pre-nitro) | `pnpm format:check` | 0 | Same 21 warnings + 1 info; 206 files checked |
| host gate (pre-nitro) | `pnpm test` | 0* | Test Files 62 passed (62), Tests 310 passed (310), vitest 5.1.2 (*exit read through a pipeline; vitest summary is unambiguous) |
| nitro trial | `pnpm add --save-exact nitro@3.0.261103-rc` | 0 | rc installed (exact-pin style preserved); only `nitro` line + lockfile changed |
| nitro trial | `pnpm type-check` (rc) | 0 | Types fine on rc |
| nitro trial | `pnpm build` (rc) | 1 | **Failed** in nitro environment stage: `cssstyle` properties.js `Unexpected token '.'` via rollup-plugin-inject/jsdom chain — decisive under FR-2 |
| nitro revert | `pnpm add --save-exact nitro@3.0.1-alpha.1` | 0 | Alpha restored; `package.json` identical to sweep commit; lockfile residue is peer-context suffix churn only (no version changes), committed as `5483e74` |
| host build (alpha) | `pnpm build` | 0* | Built in ~74s, `.output/nitro.json` generated (*exit via pipeline tail; build log complete) |
| registry | `pnpm outdated` (post-sweep) | 1 | No in-range patch/minor remains; 22 remainder rows, all justified below |
| **verification chain attempt 1** | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && docker build -f docker/Dockerfile .` | 1 | Static gates passed; test stage: `EBUSY` locked `aria-query` file, 1 suite failed to load, 308 tests passed; Docker not reached |
| **verification chain attempt 2 (retry 1)** | same exact command | 1 | Static gates passed; test stage: `EBUSY` on `expect-type`/`jsdom`, 2 workers failed to start, 289 tests passed |
| **verification chain attempt 3 (retry 2)** | same exact command (after 60s settle) | 1 | Static gates passed; test stage: worker startup timeouts (~10.6s/worker vs ~1.8s in the passing run), 1 test timeout (5s limit, ran 21s), 301 passed / 1 failed |
| docker | `docker build -f docker/Dockerfile .` | 0 | Image built (`sha256:e9aee7a4662ae6e4b5de1d841005f1c56ca228079013ad78b803bc41a59d6f1d`); `pnpm install --frozen-lockfile` (747 entries) + production `pnpm build` incl. nitro alpha all green in-container |

Failure diagnosis for attempts 1–3: the shared machine was running other agents' heavy workloads concurrently (verified via process inspection: a `vitest --coverage` run in another worktree, Playwright e2e in another, plus dozens of harness/MCP `node` processes). No orphaned processes from this worktree remained. Failures were exclusively in the vitest stage (file locks/timeouts); no assertion failed in any attempt except a timeout. Per the brief ("retry at most twice, then report failed"), no further chain attempts were made.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
|---|---|---|---|
| AC-1 | `.github/dependabot.yml` present and valid (weekly, grouped minor/patch, individual majors, PR limit set, no auto-merge) | File created (commit `c7d0e99`); YAML parsed locally; npm at `/`, weekly Monday 06:00, `open-pull-requests-limit: 5`, `minor-and-patch` group for minor/patch only (majors fall out as individual PRs), no auto-merge configuration present in Dependabot schema usage | met |
| AC-2 | Post-sweep `pnpm outdated` shows no remaining in-range patch/minor (each remainder justified); nitro disposition recorded with gate results | Post-sweep `pnpm outdated` (above): zero in-range remainders; 22 out-of-range remainders justified in Notes. Nitro: rc rejected on build failure, alpha kept (see Notes) | partially met — outdated + nitro-disposition parts met; a single-run green full chain was not obtained (3 attempts failed at the test stage under machine contention; Docker and all other components green) |

## Evidence paths

- `conductor/tracks/20261210-vite8-convex-upgrades-dependabot/verification/phase-1.md` (this file)
- `.github/dependabot.yml`, `package.json`, `pnpm-lock.yaml` (commits `c7d0e99`, `b91ea39`, `5483e74`)

## Deviations

- None outside the Phase 1 touches (`.github/dependabot.yml`, `package.json`, `pnpm-lock.yaml`, this evidence file). The Docker build was additionally run standalone after the chain attempts (the chain never reached it) so the FR-7 Docker evidence exists for the final state; this does not change the chain's exit-1 result.

## Notes

### Sweep applied (`pnpm update`, within declared ranges)

`@biomejs/biome` 2.6.10, `@react-pdf/renderer` 4.9.2, `@tailwindcss/*`/`tailwindcss` 4.3.5, `@tanstack/react-query` 5.108.7, `@tiptap/*` (5 packages) 3.35.2, `@types/node` 22.20.7, `@types/react` 19.3.3, `jose` 6.3.1, `resend` 6.43.0, `tailwind-merge` 3.7.3, `vite` 7.3.8, `vitest`/`@vitest/coverage-v8` 5.1.2. Exact pins untouched (TanStack router 1.144.0 / start 1.145.3, `convex` 1.31.2, `convex-test` 0.0.41, nitro alpha).

### `@types/dompurify` disposition

Removed. Registry marks 3.2.0 deprecated: "This is a stub types definition. dompurify provides its own type definitions". Nothing in source imports `dompurify` or `@types/dompurify` (only `isomorphic-dompurify` in `src/lib/sanitize.ts`, which bundles its own types); `pnpm type-check` passes after removal.

### Nitro disposition (FR-2)

Kept `nitro@3.0.1-alpha.1`. The rc candidate (`3.0.261103-rc`, also the `latest` dist-tag) was trialled: type-check passed, but `pnpm build` failed in the nitro environment stage (`cssstyle` `Unexpected token '.'` via the jsdom/rollup-plugin-inject chain). FR-2 permits adoption only if the full gate including build/Docker stays green, so alpha stays. Alpha subsequently built green on the host and inside Docker. Revisit with the Phase 2 TanStack Start bump, which is the proper vehicle (any workaround would have required `vite.config.ts` changes outside Phase 1 touches).

### Post-sweep `pnpm outdated` remainders (all out-of-range, none in-range patch/minor)

- **Phase 2 (Vite 8 / TanStack):** `vite` 7.3.8→8.4.2, `@tanstack/react-start` 1.145.3→1.170.1, `@tanstack/react-router`/`-devtools`/`-ssr-query` 1.144.0→1.171.0/1.167.5/1.167.3, `@tanstack/router-plugin` 1.145.2→1.170.1 (all exact-pinned), `@vitejs/plugin-react` 5.2.0→6.3.1 (major).
- **Phase 3 (Convex):** `convex` 1.31.2→1.51.1, `convex-test` 0.0.41→0.0.76 (exact-pinned), `@convex-dev/auth` 0.0.90→2.1.0 (`^0.0.90` caret blocks even 0.0.100). **Flag:** registry reports security advisories (GHSA-*) against `@convex-dev/auth@0.0.90` urging ≥0.0.100 — treat as Phase 3 priority; it cannot be fixed by an in-range update.
- **Nitro:** `3.0.1-alpha.1`→`3.0.261103-rc` — evaluated and rejected above; revisit in Phase 2.
- **0.x-caret-blocked (deliberate range change required, deferred):** `@auth/core` 0.37.4→0.41.3, `@tanstack/devtools-vite` 0.3.12→0.8.7, `@tanstack/react-devtools` 0.7.11→0.10.15, `sharp` 0.34.5→0.35.6.
- **Majors deferred to individual Dependabot PRs:** `@testing-library/jest-dom` 6.10.0→8.0.0 (registry also deprecates 6.10.0 as an incorrect minor; the safe 6.x is 6.9.1 — a deliberate downgrade/range change, not applied), `@types/node` 22.20.7→26.6.11, `isomorphic-dompurify` 2.36.0→4.10.0, `jsdom` 27.4.0→31.0.1, `lucide-react` 0.561.0→1.89.0, `marked` 16.4.2→18.4.1, `web-vitals` 5.3.0→6.2.3.

### Other observations (no action in Phase 1)

- Biome 2.6.10 CLI vs `biome.json` `$schema` 2.6.2: info-only diagnostic; migrating `biome.json` is outside Phase 1 touches.
- Vitest warns `deps.optimizer.web` is deprecated (prefer `deps.optimizer.client`); the setting lives in `vite.config.ts`, outside touches.
- `pnpm update` reported pre-existing peer-dependency issues and 6 deprecated transitive subdependencies (`@oslojs/*`, `lucia`, `tsconfck`, `whatwg-encoding`); unchanged by this phase.

## Independent re-verification

- **Date:** 2026-12-10
- **Verifier run:** independent verifier (read-only except this section and artifacts under `.conductor/evidence/`), Phase 1 of track `20261210-vite8-convex-upgrades-dependabot` on branch `t3/vite8-convex-upgrades-dependabot`, head `ebe892ccf3981a1a16a6b4b5bafe1d84bed23d58` at verification start.
- **Phase diff inspected:** `git diff aa069b791547964c3d1173980986e7652fc06f39 HEAD --stat` — 4 files (`.github/dependabot.yml`, `package.json`, `pnpm-lock.yaml`, this evidence file), within Phase 1 touches. AC-1 supported by `dependabot.yml` content (npm at `/`, weekly Monday 06:00, `open-pull-requests-limit: 5`, `minor-and-patch` group for minor/patch only, no auto-merge key). AC-2 supported by the documented post-sweep `pnpm outdated` remainders (all justified out-of-range) and the nitro rc rejection rationale (rc `pnpm build` failure in the nitro environment stage; alpha kept).
- **Exact command:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && docker build -f docker/Dockerfile .`
- **Attempts:** 2 (attempt 1 failed only with host-contention symptoms; attempt 2 passed — within the brief's max of 2 extra retries for contention-only failures)
  - Attempt 1: exit 1 at the test stage only — static gates passed; vitest reported 2 `TestTimeoutError` failures (`convex/__tests__/newsletter.adminList.test.ts`, `src/routes/__tests__/admin-blog-taxonomy.a11y.test.tsx`), 1 unhandled worker-start timeout (`UmamiScript.test.tsx`), Test Files 2 failed | 59 passed (61), Tests 2 failed | 306 passed (308), duration 384.85s. No assertion, type, lint, format, or build errors. Docker not reached.
  - Attempt 2: exit 0 — type-check clean; lint and format:check passed with the same 21 pre-existing warnings + 1 info (biome `$schema` 2.6.2 vs CLI 2.6.10), 206 files checked; tests Test Files 62 passed (62), Tests 310 passed (310), duration 117.24s; Docker build completed including in-container `pnpm build` and nitro alpha build.
- **Exit code (passing attempt):** 0
- **Docker image id (passing attempt):** `sha256:497b167f4609eeaf55f1f4837ade9d9622b3abc620a76af06f3fe4da65868196`
- **Verdict:** pass — the exact chain is green end-to-end on independent re-verification; attempt-1 failure was contention-only (worker/test timeouts, no assertion failures), and the implementer's 3 historical contention-failed attempts documented above are superseded by this pass. No code was edited by the verifier.

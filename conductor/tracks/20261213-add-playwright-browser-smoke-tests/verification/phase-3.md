# Phase 3 Verification — CI wiring

- Track: `20261213-add-playwright-browser-smoke-tests` — Add minimal Playwright browser smoke tests
- Phase: 3 — CI wiring
- Date: 2026-12-14
- Branch: `feat/20261213-add-playwright-browser-smoke-tests`
- Base commit: `ca28fde8945f5faec5aad6692514231a723cf9a4`
- Head commits (phase task commits, before this evidence commit):
  - `170029dfa0468794cb48521a91ff2aa378d5fb90` ci(e2e): add playwright smoke job to deploy workflow
- Result: **blocked** — implementation complete (P3.T1 done, P3.T2 verified
  structurally), but the phase verification chain
  (`pnpm exec playwright install chromium && pnpm test:e2e && pnpm type-check && pnpm lint && pnpm format:check && pnpm test`)
  was NOT RUN by this agent: the Playwright/e2e commands are outside the
  phase-executor shell allowlist. The primary agent runs the full chain.
  Real CI execution proof happens at PR watch after this track's PR opens —
  the CI job has not run yet and no such claim is made here.

## What was implemented

- `.github/workflows/deploy.yml` (P3.T1, FR-5): added a new independent
  `e2e` job between `test` and `build-and-push` (+22 lines, nothing else in
  the file changed — `git diff` shows insertions only):
  - No `needs` and no job-level `if:` — it does not gate `build-and-push` /
    `deploy` and does not mask the unit-test signal from the `test` job.
  - Mirrors the `test` job setup exactly: `actions/checkout@v4`,
    `pnpm/action-setup@v4` (version 12.4.1), `actions/setup-node@v4`
    (node 24, `cache: 'pnpm'`), `pnpm install --frozen-lockfile`.
  - `pnpm exec playwright install --with-deps chromium` — `--with-deps` is
    required on ubuntu runners (plain install fails headless launch there).
  - `pnpm test:e2e` — the Playwright `webServer` builds and previews the app
    itself, so no separate build step was added.
  - `actions/upload-artifact@v4` guarded by `if: failure()`, uploading
    `test-results/` as `playwright-results` with `retention-days: 7` (trace
    `retain-on-failure` + screenshot `only-on-failure` from
    `playwright.config.ts` land under `test-results/`).
  - `timeout-minutes: 15` (browser download + build + specs fit comfortably;
    a cap, not a target runtime).
  - The browser binary is NOT cached (no `actions/cache` for ms-playwright
    paths) per NFR-2; pnpm store caching via setup-node stays as-is. No
    secrets or extra env are referenced by the job (NFR-4) — the app shell
    renders with the public defaults already in `playwright.config.ts`.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` passes (run by this agent; allowed gate) |
| static | `pnpm lint` | 0 | Biome: 21 pre-existing warnings + 1 info (biome.json schema-version notice) across 239 files; none introduced by this phase (YAML is outside Biome's `files.includes`) |
| format | `pnpm format:check` | 0 | Same Biome check; exits 0, no collateral damage from the YAML-only change |
| e2e (phase verification) | `pnpm exec playwright install chromium && pnpm test:e2e && pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | — | NOT RUN by this agent — `playwright install` / `test:e2e` are allowlist-denied by design; pending the primary agent's run of the full chain |
| unit | `pnpm test` | — | NOT RUN by this agent; part of the chain the primary runs |
| ci-structure (P3.T2) | Read of final `.github/workflows/deploy.yml` | 0 | Workflow triggers on `pull_request` to `main` (lines 6–7); the `e2e` job (lines 37–57) has no `needs` and no job-level `if:`, so it runs on PRs — and also on push-to-main / `workflow_dispatch`, which is acceptable. Real CI proof at PR watch; the CI job has NOT run yet |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-5 | Separate CI e2e job installs Chromium and runs the suite on PRs/pushes; failure artifacts retained | `deploy.yml` `e2e` job (commit `170029d`): `--with-deps chromium` install, `pnpm test:e2e`, failure-only `playwright-results` artifact (7-day retention); structural trigger check in the table above | pending primary verification + PR watch |
| AC-5 | CI `e2e` job green on the PR; existing `test` job unchanged | `git diff` shows only the 22-line `e2e` job insertion; `test`, `build-and-push`, and `deploy` jobs untouched. CI-green proof requires actually running the workflow on the track PR — not yet run, not claimed | pending PR watch |
| NFR-2 | Fast: Chromium only, minutes not tens of minutes | Chromium-only install; `timeout-minutes: 15` cap; no browser-binary caching added | done (structural) |
| NFR-4 | Passes in CI without production data or secrets beyond public env values | `e2e` job references no secrets and sets no env; `playwright.config.ts` already defaults `VITE_CONVEX_URL` to the public site URL | done (structural) |
| P3.T1 | CI e2e job with artifact upload on failure | Commit `170029d` | done |
| P3.T2 | Verify the job triggers on pull requests | Final YAML read: `pull_request` → `main` trigger present; `e2e` job unrestricted by `needs`/`if` | done (structural; CI proof at PR watch) |

## Evidence paths

- This report: `conductor/tracks/20261213-add-playwright-browser-smoke-tests/verification/phase-3.md`
- Changed file: `.github/workflows/deploy.yml` (commit `170029dfa0468794cb48521a91ff2aa378d5fb90`, +22 lines, insertions only)
- Phase 1/2 suites the job runs: `playwright.config.ts`, `e2e/public-pages.spec.ts`, `e2e/navigation.spec.ts`, `e2e/command-palette.spec.ts`

## Deviations

- None. Only `.github/workflows/deploy.yml` was modified (plus this evidence
  file); no existing job was reformatted or otherwise changed, and no file
  outside `Touches` was touched.

## Notes

- The phase verification chain was NOT RUN by this agent (allowlist); the
  primary agent runs it. This phase is therefore reported **blocked**, not
  verified — do not mark it verified until the primary's chain run and the
  PR-watch CI result are recorded.
- P3.T2 was verified by reading the final YAML structure, not by running CI
  (impossible from here). Real CI execution proof happens at PR watch after
  this track's PR opens; say exactly that — the CI job has not run.
- The `e2e` job also runs on push-to-main and `workflow_dispatch` (no
  job-level `if:`). That is acceptable per the brief and noted here for the
  record.
- Allowed gates (`pnpm type-check`, `pnpm lint`, `pnpm format:check`) were
  run by this agent and all exited 0; they do not cover YAML, so they only
  confirm no collateral damage. Lint/format output shows only the
  pre-existing warnings (e.g. `noArrayIndexKey`, `useOptionalChain`,
  `noNonNullAssertion`) and the Biome schema-version info notice.

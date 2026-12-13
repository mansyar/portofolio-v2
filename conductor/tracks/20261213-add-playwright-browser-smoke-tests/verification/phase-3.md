# Phase 3 Verification — CI wiring

- Track: `20261213-add-playwright-browser-smoke-tests` — Add minimal Playwright browser smoke tests
- Phase: 3 — CI wiring
- Date: 2026-12-14
- Branch: `feat/20261213-add-playwright-browser-smoke-tests`
- Base commit: `ca28fde8945f5faec5aad6692514231a723cf9a4`
- Head commits (phase task commits, before this evidence update):
  - `170029dfa0468794cb48521a91ff2aa378d5fb90` ci(e2e): add playwright smoke job to deploy workflow
  - `fa27f658cb33b573b31033d148d2122ce046f266` docs(conductor): add phase 3 verification evidence for playwright smoke tests
- Result: **verified** — P3.T1 and P3.T2 complete; the primary agent ran the
  full phase verification chain
  (`pnpm exec playwright install chromium && pnpm test:e2e && pnpm type-check && pnpm lint && pnpm format:check && pnpm test`)
  on 2026-12-14 with all steps exit 0 (see `## Primary verification` below).
  Caveat: real CI execution of the new `e2e` job has NOT happened yet — it
  will run on this track's pull request and be watched then
  (workflow `pr.watch_ci`). Trigger verification so far is structural only;
  no claim is made here that the CI job has run.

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
| e2e (phase verification) | `pnpm exec playwright install chromium && pnpm test:e2e && pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 0 | Full chain run by the primary agent 2026-12-14 (allowlist-denied for the phase executor); see `## Primary verification` |
| unit | `pnpm test` | 0 | Run by the primary agent as part of the chain: 79 test files / 679 tests passed |
| ci-structure (P3.T2) | Read of final `.github/workflows/deploy.yml` | 0 | Workflow triggers on `pull_request` to `main` (lines 6–7); the `e2e` job (lines 37–57) has no `needs` and no job-level `if:`, so it runs on PRs — and also on push-to-main / `workflow_dispatch`, which is acceptable. Real CI proof at PR watch; the CI job has NOT run yet |

## Primary verification

Run by the primary agent on 2026-12-14 (the phase executor's shell allowlist
denies the Playwright/e2e commands; the executor ran only the three allowed
gates above, which the primary's chain re-confirmed):

| Command | Exit | Summary |
| --- | --- | --- |
| `pnpm exec playwright install chromium` | 0 | Browser already present locally; download reliability proven in Phase 1 (126.1 MiB) |
| `pnpm test:e2e` | 0 | `6 passed (46.5s)` including the webServer production build — home 1.8s, command palette 2.4s, header navigation 2.9s, about 1.8s, projects 1.8s, blog 1.6s |
| `pnpm type-check` | 0 | `tsc --noEmit` passes |
| `pnpm lint` | 0 | 239 files; 21 pre-existing warnings + 1 info, none from this track's files |
| `pnpm format:check` | 0 | Same pre-existing diagnostics only |
| `pnpm test` | 0 | Test Files 79 passed, Tests 679 passed |

Caveat: real CI execution of the new `e2e` job has NOT happened yet. It will
run on this track's pull request and be watched then (workflow
`pr.watch_ci`). P3.T2 trigger verification remains structural (YAML read:
`pull_request` → `main` trigger, `e2e` job with no `needs` and no job-level
`if:`); do not claim the CI job has run until the PR watch records it.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-5 | Separate CI e2e job installs Chromium and runs the suite on PRs/pushes; failure artifacts retained | `deploy.yml` `e2e` job (commit `170029d`): `--with-deps chromium` install, `pnpm test:e2e`, failure-only `playwright-results` artifact (7-day retention); structural trigger check; primary ran `playwright install chromium` + `pnpm test:e2e` locally, exit 0 (6 passed) | evidenced (CI execution at PR watch) |
| AC-5 | CI `e2e` job green on the PR; existing `test` job unchanged | `git diff` shows only the 22-line `e2e` job insertion; `test`, `build-and-push`, and `deploy` jobs untouched; primary's full chain exit 0 locally. Honest caveat: the CI `e2e` job itself has NOT run yet — it runs on this track's PR and is watched via `pr.watch_ci`; structural trigger verification only so far | evidenced (CI execution pending PR watch) |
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

- The phase executor did not run the Playwright/e2e commands (allowlist);
  the primary agent ran the full verification chain on 2026-12-14, all exit
  0 (see `## Primary verification`), and this report was finalized to
  **verified** on that basis.
- P3.T2 was verified by reading the final YAML structure, not by running CI.
  Real CI execution of the `e2e` job has NOT happened yet: it will run on
  this track's pull request and be watched then (workflow `pr.watch_ci`).
  Say exactly that — the CI job has not run.
- The `e2e` job also runs on push-to-main and `workflow_dispatch` (no
  job-level `if:`). That is acceptable per the brief and noted here for the
  record.
- Allowed gates (`pnpm type-check`, `pnpm lint`, `pnpm format:check`) were
  run by this agent and all exited 0; they do not cover YAML, so they only
  confirm no collateral damage. Lint/format output shows only the
  pre-existing warnings (e.g. `noArrayIndexKey`, `useOptionalChain`,
  `noNonNullAssertion`) and the Biome schema-version info notice.

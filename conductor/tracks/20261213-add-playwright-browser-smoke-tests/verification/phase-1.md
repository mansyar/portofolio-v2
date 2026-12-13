# Phase 1 Verification — Playwright harness + home proof

- Track: `20261213-add-playwright-browser-smoke-tests` — Add minimal Playwright browser smoke tests
- Phase: 1 — Playwright harness + home proof
- Date: 2026-12-14
- Branch: `feat/20261213-add-playwright-browser-smoke-tests`
- Base commit: `db40620f06432ed88b8d2783f8ba34156164d7de`
- Head commits (phase task commits, before this evidence commit):
  - `02d9c57` chore(deps): add @playwright/test and test:e2e script
  - `d330701` test(e2e): add chromium playwright harness with build+preview webServer
  - `7fd4cb0` test(e2e): add home smoke spec with structural markers
- Result: **blocked** — implementation is complete and the allowed static gates pass,
  but the phase verification command (`pnpm exec playwright install chromium &&
  pnpm test:e2e`) is outside the phase agent's shell allowlist and was NOT RUN by
  this agent. It is pending primary-agent execution. Phase is not claimed verified.

## What was implemented

- `package.json`: `"test:e2e": "playwright test"` script next to the other test
  scripts. The `@playwright/test` devDependency (already installed by the primary
  agent, resolved 1.66.0) and the `pnpm-lock.yaml` changes were committed as part
  of this phase (commit `02d9c57`); `pnpm add` was not re-run.
- `playwright.config.ts`: Chromium-only project (`devices["Desktop Chrome"]`),
  `testDir: "./e2e"`, `retries: 0`, `trace: "retain-on-failure"`,
  `screenshot: "only-on-failure"`, `use.baseURL: "http://127.0.0.1:43173"`.
  `webServer` runs `pnpm build && node .output/server/index.mjs` (the proven
  Nitro preview mechanism, not `vite preview`) on fixed port 43173 with
  `reuseExistingServer: false`, `timeout: 300_000`, and env
  `PORT=43173` plus `VITE_CONVEX_URL` defaulting to the public
  `https://api.ansyar.dev` (see Deviations).
- `e2e/smoke.spec.ts`: home smoke — `page.goto("/")`, then auto-waiting
  structural assertions only: `main` landmark visible, level-1 heading
  (`/Muhammad Ansyar Rafi Putra/`, the actual heading in `src/routes/index.tsx`)
  visible, and the header nav link "Projects" (exact, scoped to `header`)
  visible. No `waitForTimeout`, no sleeps, no data-content assertions.
- `.gitignore`: `test-results/` and `playwright-report/` appended under Testing
  (deviation, below).

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` passes, including `playwright.config.ts` and `e2e/smoke.spec.ts` under strict + `noUnusedLocals` |
| static | `pnpm lint` | 0 | Biome: 21 pre-existing warnings + 1 info (biome.json schema-version notice) across the repo; no findings in touched files; 237 files checked |
| format | `pnpm format:check` | 0 | Same Biome check; no format findings in touched files |
| audit | grep for `waitForTimeout` in `e2e/` | 0 | No matches |
| e2e (phase verification) | `pnpm exec playwright install chromium && pnpm test:e2e` | NOT RUN | Outside phase-agent allowlist by design; pending primary-agent execution. Includes P1.T1.2 (Chromium install reliability evidence for the CI caching assumption) |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | `pnpm test:e2e` passes locally against the built+previewed app | Harness (`playwright.config.ts`) and home spec implemented and committed; the run itself is NOT RUN by this agent (allowlist) and is pending the primary agent | blocked (pending primary run) |
| FR-2 (home) | Home smoke spec asserts structural markers only | `e2e/smoke.spec.ts`: main landmark, level-1 heading, header "Projects" link; no data-content assertions | done (execution pending primary) |
| NFR-1 | Deterministic: auto-waiting assertions only, retries off | `retries: 0` explicit in config; spec uses only auto-waiting `expect(...).toBeVisible()`; grep confirms no `waitForTimeout` in `e2e/` | done |
| NFR-2 | Fast: Chromium only | Single `chromium` project with Desktop Chrome device; no other browsers configured | done |

## Evidence paths

- This report: `conductor/tracks/20261213-add-playwright-browser-smoke-tests/verification/phase-1.md`
- Config/spec under test: `playwright.config.ts`, `e2e/smoke.spec.ts`
- Primary-agent e2e run output (Chromium install + `pnpm test:e2e`): to be appended
  by the primary agent when it runs the verification command.

## Deviations

- `.gitignore` (outside Touches, smallest necessary): appended `test-results/`
  and `playwright-report/` under Testing so Playwright runs never dirty the tree.
- Assumption correction (spec assumed the app shell renders with Convex env
  absent): the app throws at import-time without `VITE_CONVEX_URL`, so
  `playwright.config.ts` sets the webServer env
  `VITE_CONVEX_URL: process.env.VITE_CONVEX_URL ?? "https://api.ansyar.dev"`.
  `https://api.ansyar.dev` is the site's public Convex URL, shipped to every
  browser (not a secret); a comment in the config explains why.
- `package.json` / `pnpm-lock.yaml` devDependency changes were made by the
  primary agent before handoff and committed here (`02d9c57`) as instructed;
  `pnpm add` was not re-run by this agent.

## Notes

- P1.T1 is partial: the devDependency + `test:e2e` script are done, but P1.T1.2
  (install Chromium locally and record download-reliability evidence for the CI
  caching assumption) requires `pnpm exec playwright install chromium`, which is
  outside this agent's allowlist — the primary agent runs it with the phase
  verification command.
- Preview mechanism is the proven Nitro server (`node .output/server/index.mjs`
  on env `PORT`), not `vite preview`; the build runs inside the webServer
  command with a 300s timeout.
- Lint/format output includes only pre-existing warnings (e.g. `noArrayIndexKey`,
  `useOptionalChain`, `noNonNullAssertion` in untouched files) and a Biome
  schema-version info notice; no new warnings from this phase's files.

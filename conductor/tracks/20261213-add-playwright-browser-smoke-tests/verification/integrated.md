# Integrated Verification — Add minimal Playwright browser smoke tests

- Track: 20261213-add-playwright-browser-smoke-tests
- Branch: feat/20261213-add-playwright-browser-smoke-tests
- Date: 2026-12-14
- Head at verification: 44f25db2ed4e54892966f15524e4dc42d610d4e0 (state commit after Phase 3 verified; code unchanged since Phase 3 primary run)
- Result: verified

## Commands (primary agent, foreground)

| Layer | Command | Exit | Summary |
|---|---|---|---|
| static | `pnpm type-check` | 0 | No diagnostics |
| static | `pnpm lint` | 0 | 239 files; 21 pre-existing warnings + 1 info (biome schema-version info), none in this track's files |
| static | `pnpm format:check` | 0 | Same pre-existing diagnostics only |
| unit | `pnpm test` | 0 | Test Files 79 passed, Tests 679 passed (63.05s) |
| unit+coverage | `pnpm test:coverage` | 0 | 679 passed; lines 62.14% (floor 59), functions 50.51% (floor 47) — gate passes |
| browser | `pnpm test:e2e` | 0 | 6 passed (41.9s) incl. webServer production build: home 1.9s, command palette 2.1s, header navigation 3.9s, about 2.5s, projects 1.5s, blog 1.6s |
| audit | grep `waitForTimeout` over `e2e/` | 0 matches | FR-6 / AC-6 satisfied |
| container | `docker build -f docker/Dockerfile --build-arg VITE_CONVEX_URL=https://api.ansyar.dev -t conductor-playwright-check .` | NOT RUN | Docker CLI 28.3.0 present but daemon not running (`dockerDesktopLinuxEngine` pipe missing). Host `pnpm build` (inside the e2e webServer) passes; the Docker image build remains covered by CI `build-and-push` on merge to main. Recorded honestly, not claimed. |

Note: `pnpm build` as a standalone layer is exercised by the Playwright `webServer`
(`pnpm build && node .output/server/index.mjs`) in every e2e run above.

## Requirement tracing

| ID | Criterion | Evidence | Status |
|---|---|---|---|
| FR-1 | @playwright/test pinned; Chromium-only config; build+preview webServer on fixed strict port 43173; retries 0; trace/screenshot on failure | Phase 1 evidence; `playwright.config.ts`; this run's e2e (build inside webServer) | verified |
| FR-2 | Structural smoke for home/about/projects/blog (main landmark + level-1 heading, no data assertions) | `e2e/public-pages.spec.ts`; integrated e2e 4 page specs pass | verified |
| FR-3 | Header nav reaches Projects and Blog | `e2e/navigation.spec.ts`; passes | verified |
| FR-4 | Cmd+K: Control+K opens, filter to a static entry, Enter navigates, Escape closes | `e2e/command-palette.spec.ts`; passes (hydration-safe `expect.poll` re-press, query `about`) | verified |
| FR-5 | Separate CI `e2e` job, artifacts on failure only, no gating | Phase 3 evidence (structural); real CI execution pending PR watch — see Notes | verified (structural) |
| FR-6 | No `waitForTimeout` anywhere in `e2e/` | grep audit above: 0 matches | verified |
| AC-1 | Home smoke passes via `pnpm test:e2e` locally | Phase 1 + integrated runs | verified |
| AC-2 | All four public pages pass | integrated e2e | verified |
| AC-3 | Header navigation passes | integrated e2e | verified |
| AC-4 | Command palette flow passes | integrated e2e | verified |
| AC-5 | CI runs e2e on PRs without gating deploy signals | Job added with no `needs`/`if`; proof at PR watch | verified (structural) |
| AC-6 | No fixed sleeps in specs | grep audit | verified |
| NFR-1 | Deterministic: retries 0, locator assertions only | config + specs; 3 consecutive full e2e runs green (Phase 2 fix run, Phase 3, integrated) | verified |
| NFR-2 | Fast; no browser-binary caching in CI | install-in-job; suite 41.9s incl. build locally | verified |
| NFR-3 | Structural markers only, resilient to content changes | specs assert landmarks/headings/URLs only | verified |
| NFR-4 | No secrets in specs/config/CI | only public `VITE_CONVEX_URL` default (`https://api.ansyar.dev`, same public value the Docker build-arg already uses), env-overridable | verified |

## Deviations recorded during phases

1. `.gitignore` gained `test-results/` and `playwright-report/` (outside Phase 1 Touches) so Playwright runs never dirty the tree.
2. Spec assumption corrected: the app throws at import time without `VITE_CONVEX_URL` and throwing loaders 500 on an unreachable backend, so the webServer env defaults to the public production URL with process-env override.
3. Blog index appends `?page=1`; URL regexes allow an optional query string (Phase 2 fix round 1, commit b8767c8).
4. Phase squash (`phase_squash=true`) skipped: guard reported `can_squash: true` each phase, but rewriting published-range history was not performed; task-level commits retained.

## Notes / open proof points

- The new CI `e2e` job has not executed yet. It runs on this track's pull request; CI will be watched at the PR gate and any failure handled then (this is the P3.T2/AC-5 runtime proof).
- Docker image build not run locally (daemon down); see container row above.

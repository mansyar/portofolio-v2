## Summary

Adds a minimal Playwright browser smoke suite for the public site: a Chromium-only harness that builds and previews the production app, structural specs for the home/about/projects/blog pages, header navigation, and the Cmd+K command palette — plus a non-gating CI `e2e` job that runs the suite on every PR. This closes the gap where a broken client bundle, hydration error, or routing regression could pass all unit tests and merge green.

## Track

- **ID:** `20261213-add-playwright-browser-smoke-tests`
- **Type:** feature
- **Spec:** [`conductor/archive/20261213-add-playwright-browser-smoke-tests/spec.md`](conductor/archive/20261213-add-playwright-browser-smoke-tests/spec.md)
- **Plan:** [`conductor/archive/20261213-add-playwright-browser-smoke-tests/plan.md`](conductor/archive/20261213-add-playwright-browser-smoke-tests/plan.md)
- **Review:** [`conductor/archive/20261213-add-playwright-browser-smoke-tests/review.md`](conductor/archive/20261213-add-playwright-browser-smoke-tests/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Playwright harness + home smoke | Install `@playwright/test`, Chromium-only config with build+preview webServer, `test:e2e` script, home structural smoke | verified | `c0bc0eb` | `.gitignore` gained `test-results/`/`playwright-report/` (outside Touches, smallest necessary); webServer env defaults `VITE_CONVEX_URL` to the public deployment URL — see Deviations |
| 2: Public-page, navigation, and palette specs | Structural specs for the four public pages, header nav, Cmd+K flow | verified | `8042bf0` | Blog index appends `?page=1`; URL assertions tolerate the query string (fix `b8767c8`). Home assertions migrated, `smoke.spec.ts` removed |
| 3: CI browser smoke stage | Independent `e2e` job mirroring `test` setup, Chromium in-job, failure-only artifacts | verified | `5cfdf78` | Real CI execution proof happens on this PR (watched); evidence records it as structural until then |

## Requirements

- [x] `FR-1` — Playwright installed; Chromium-only project; build+preview `webServer` on fixed strict port 43173; `retries: 0`; `pnpm test:e2e` (test: `playwright.config.ts`)
- [x] `FR-2` — Home/about/projects/blog load in a real browser with structural markers only (URL, `main` landmark, level-1 heading) (test: `e2e/public-pages.spec.ts`)
- [x] `FR-3` — Header navigation reaches Projects and Blog (test: `e2e/navigation.spec.ts`)
- [x] `FR-4` — Cmd+K palette: open, filter a static entry, Enter navigates, Escape closes (test: `e2e/command-palette.spec.ts`)
- [x] `FR-5` — CI `e2e` job on PRs/pushes: setup parity with `test`, `playwright install --with-deps chromium`, failure-only `test-results/` upload, no deploy gating (test: `.github/workflows/deploy.yml`)
- [x] `FR-6` — Existing unit suite, `verify_phase`, and coverage floors (59/47) unchanged and green
- [x] `AC-1` — `pnpm test:e2e` exits 0 against the built+previewed app on 127.0.0.1:43173
- [x] `AC-2` — Four public pages render with structural markers
- [x] `AC-3` — Header navigation reaches Projects and Blog
- [x] `AC-4` — Cmd+K flow filters, navigates, and closes
- [x] `AC-5` — CI runs the browser suite on PRs and publishes failure artifacts (job defined; first execution on this PR)
- [x] `AC-6` — `verify_phase` unchanged/excluded from e2e; unit + coverage gates still pass

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| unit | `pnpm test` | pass — 679 tests (79 files) | `conductor/archive/20261213-add-playwright-browser-smoke-tests/verification/integrated.md` |
| coverage | `pnpm test:coverage` | pass — lines 62.14% (floor 59), functions 50.51% (floor 47) | same |
| browser smoke | `pnpm test:e2e` | pass — 6 passed incl. webServer production build | same |
| static | `pnpm type-check` | pass | same |
| lint/format | `pnpm lint` / `pnpm format:check` | pass (21 pre-existing warnings + 1 info; none in track files) | same |
| build | `pnpm build` | pass | same |
| docker | `docker build -f docker/Dockerfile .` | **not run** — Docker daemon unavailable locally; host install+build passed; CI `build-and-push` builds the image post-merge | same |

## Review

- **Verdict:** `PASS WITH FINDINGS`
- **Rounds:** 1 fix round
- **Fixed:** 3 findings (workflow.md e2e prose completed; `@playwright/test` pinned exactly to 1.66.0; README documents the public-backend default)
- **Accepted/deferred:** 3 (prod-backend coupling → follow-up issue below; Docker build unrun locally → CI post-merge; phase squash skipped, no-reset constraint) — see `review.md`

## Deviations and risks

- **`.gitignore`** gained `test-results/` + `playwright-report/` (outside the plan's Touches): Playwright's default output dirs would otherwise dirty the tree on every run. Minimal and necessary.
- **`VITE_CONVEX_URL` default:** the spec assumed the built app renders markers with the env var absent. That is false (import-time throw in `src/lib/convex/client.ts`; throwing route loaders 500 when Convex is unreachable). The webServer env therefore defaults to the public deployment URL `https://api.ansyar.dev` (already used as the Docker build-arg; not a secret), overridable by the process env. Risk: the suite depends on production Convex availability — tracked as a follow-up below.
- **Blog URL assertions** tolerate `?page=1` (the blog index defaults the query param); found by the first failing e2e run, fixed in `b8767c8`. Not an app bug.
- **Phase squash skipped** although configured: squashing needs a history rewrite and this run forbids reset/force-push. Task-level commits retained.
- **Docker image build not run locally** (daemon down, retried): mitigated by green host install/build, the Dockerfile already copying `pnpm-workspace.yaml`, and CI building the image on merge.

## Follow-ups

- #48 — Decouple e2e from the production backend (make loaders degrade to fallbacks when Convex is unreachable so e2e can run against a dummy/local URL)

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>
```

Reverting removes the Playwright dependency, specs, config, CI job, and doc updates. No migrations, feature flags, or data state are involved; no runtime behavior changes.

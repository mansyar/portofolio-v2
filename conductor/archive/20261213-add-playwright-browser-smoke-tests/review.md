# Review — 20261213-add-playwright-browser-smoke-tests

- **Verdict:** PASS (pass_with_findings)
- **Reviewed range:** `3b36a91..4dd1307` (base → post-doc-sync head)
- **Reviewer areas:** requirements (ok), correctness (issue→debt only), evidence (ok modulo REV-1), style (ok), CI (ok)
- **Requirements:** FR-1..FR-6 and AC-1..AC-6 implemented as specified. Chromium-only harness, build+preview webServer on fixed port 43173 (`reuseExistingServer: false`, `retries: 0`, trace retain-on-failure, screenshot only-on-failure); structural-only specs (URL + `main` + h1) for home/about/projects/blog; header navigation to Projects/Blog; Cmd+K palette (filter static entry, Enter navigates, Escape closes); independent non-gating CI `e2e` job with failure-only artifacts; no `src/`/coverage-floor changes (`waitForTimeout` grep clean).

## Findings and dispositions

| ID | Sev | Finding | Disposition |
| --- | --- | --- | --- |
| REV-1 | medium | `conductor/workflow.md` doc-sync incomplete: Verification Strategy still claimed "no E2E runner", no browser layer/row; Deployment still described three stages and a uniform 30-minute timeout | **Fixed** — workflow.md Verification Strategy (4 layers incl. browser smoke), Commands table row, and Deployment (parallel `e2e` job, 15-min timeout, failure-only artifacts, PR scoping corrected) updated in the review-fix commit |
| REV-2 | medium | `playwright.config.ts:31` defaults `VITE_CONVEX_URL` to production `https://api.ansyar.dev` when unset — public/non-secret (NFR-4 satisfied literally) but couples e2e to prod Convex availability; spec's env-absent edge case proved false (import-time throw; throwing loaders 500 when unreachable) | **Debt recorded** — follow-up https://github.com/mansyar/portofolio-v2/issues/48 (make loaders degrade to fallbacks so e2e can use a dummy/local backend). README `pnpm test:e2e` row now documents the default. Env override preserved |
| REV-3 | low | Docker image build not run (daemon down) although workflow.md requires `docker build` for package.json/lockfile changes | **Override** — retried twice during the track/integrated verification; Docker Desktop engine unavailable locally. Host `pnpm install --frozen-lockfile` + `pnpm build` passed, Dockerfile already copies `pnpm-workspace.yaml`, and CI `build-and-push` builds the image on merge to `main`. Residual risk low |
| REV-4 | low | `phase_squash: true` allowed by guard but skipped; task-level commits retained | **Override** — squashing requires history rewrite (`reset`), which the running automation forbids (never reset/force-push). Disclosed in integrated.md; task commits retained as-is |
| REV-5 | low | `@playwright/test` was `^1.66.0` caret range while docs said "pinned" | **Fixed** — pinned exactly `1.66.0` in package.json + lockfile specifier; e2e re-run green (below) |

## Judgment calls assessed

- (a) `.gitignore` `test-results/` + `playwright-report/` outside Phase 1 Touches — accepted, smallest necessary (runs would otherwise dirty the tree).
- (b) Public Convex URL default — accepted as debt (REV-2); not a secret, env-overridable, documented.
- (c) CI `e2e` job without job-level `if:` (also runs on push/dispatch) — accepted per spec FR-5 ("PRs/pushes"); does not gate `build-and-push`/`deploy` (`needs: test` only).
- (d) Docker build unrun — override (REV-3).
- (e) Squash skipped — override (REV-4).

## Post-fix verification (review-fix round 1)

- `pnpm format:check` — exit 0 (21 pre-existing warnings + 1 info, none in track files)
- `pnpm test:e2e` — exit 0, 6 passed (38.7s incl. webServer production build), after the exact-pin change
- REV-2 follow-up filed: https://github.com/mansyar/portofolio-v2/issues/48

## Open proof points (PR watch)

- Real CI execution of the new `e2e` job on this PR (structural verification only until then — recorded honestly in phase-3.md/integrated.md).
- `test` job green on the PR (existing gate; unchanged by this track).
- Post-merge: CI `build-and-push` Docker image build (REV-3 residual check).

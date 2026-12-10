# Phase 1 Verification — Diagnose and decide the recovery path

- Track: `20261211-fix-vite8-production-deploy` — Fix failed Vite 8 production deploy and add post-deploy smoke checks
- Phase: 1 — Diagnose and decide the recovery path
- Date: 2026-12-11 (primary-verified facts dated 2026-12-10; cheap re-runs this phase)
- Branch: `t3/fix-vite8-production-deploy`
- Base: `a0fd960812d607f2611a75e356b432add27a9e32`
- Head at verification: `a0fd960812d607f2611a75e356b432add27a9e32` (evidence commit contains this file)
- Result: **verified**

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | ---: | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` passed on the unchanged tree (sanity check per phase contract). pnpm first installed the locked dependency set into the gitignored `node_modules/`; `git status --short` remained clean afterwards. |
| diagnosis | `gh run view 48552097637 --log-failed` | 0 | Failed `deploy` job log retrieved; `Deploy Convex Schema` step error verbatim in the diagnosis table below. |
| diagnosis | `gh run view 48553284503 --log-failed` (filtered) | 0 | Same `Deploy Convex Schema` / `BadJsonBody` failure on the capture-push run. |
| diagnosis | `gh run view 48552097637`, `gh run view 48553284503`, `gh run view 48477521929` | 0 | Job/step status for both failed main runs and the last green main deploy (pre-Vite-8). |
| inventory | `gh run list --limit 20 --json databaseId,workflowName,headBranch,event,status,conclusion,headSha,createdAt` | 0 | Recent Build & Deploy / Dependabot Updates runs sampled; table below. |
| inventory | `gh run view 48552563736` | 0 | Dependabot PR (`dependabot/npm_and_yarn/jsdom-31.0.1`): `test` ✓, `build-and-push` and `deploy` skipped. |
| probe | `curl.exe -s -w "\nHTTP:%{http_code}\n" https://api.ansyar.dev/version` | 0 | HTTP 200, body `unknown`. |
| inventory | `git branch --show-current; git rev-parse HEAD; git status --short; git log --oneline -5` | 0 | Branch `t3/fix-vite8-production-deploy`, HEAD `a0fd960`, clean tree at start of phase. |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Phase-1 evidence contains the diagnosis table: failed job/step/error, owner-confirmed backend version, compatibility conclusion, chosen recovery path, and the `deploy.yml` inventory (verifies FR-1, FR-2) | Diagnosis and recovery-decision tables below; backend-version state recorded from the primary-verified probe + RM-7 record + no-green-deploy-since evidence, with the primary's autonomous decision and flip condition stated explicitly (no interactive owner answer was available inside this run — see Notes) | **Met** |
| FR-1 | Diagnosis recorded: failed job/step/error verbatim, current production backend version, compatibility conclusion, `deploy.yml` inventory (triggers per job, branch filters, concurrency, timeouts, dependabot/PR behavior) | Diagnosis table and inventory table below | **Met** |
| FR-2 | Recovery decision recorded before any workflow edit: (a) backend-first or (b) pin deploy-step CLI, with rationale and exact owner steps | Recovery decision recorded below, verbatim from the primary-supplied decision in the phase brief | **Met** |

## Diagnosis

### Failed runs (verbatim)

| Field | Run `48552097637` (Vite 8 merge) | Run `48553284503` (capture push) |
| --- | --- | --- |
| Trigger / head | `push` to `main`, `db70c648a2fa959169919d6f1c6835979d294170`, created `2026-12-10T13:03:35Z` | `push` to `main`, `805d319190b172c2edb5f3017a32b4aa07e3e535` (then-current `origin/main` tip), created `2026-12-10T13:10:09Z` |
| Jobs | `test` ✓ 1m5s, `build-and-push` ✓ 3m16s, `deploy` ✗ 56s | `test` ✓ 1m0s, `build-and-push` ✓ 1m21s, `deploy` ✗ 21s |
| Failing job / step | `deploy` job, step **Deploy Convex Schema** (`pnpm exec convex deploy --cmd 'echo deployed'`, with `CONVEX_SELF_HOSTED_URL` / `CONVEX_SELF_HOSTED_ADMIN_KEY` from secrets); subsequent `Trigger Coolify Webhook` step did not run (`-` skipped); step exit code 1 | Same job, same step, same command; `Trigger Coolify Webhook` skipped; step exit code 1 |
| Error (verbatim) | `✖ Error: Unable to start push to ***` followed by `✖ Error fetching POST  ***/api/deploy2/evaluate_push 400 Bad Request: BadJsonBody: Failed to deserialize the JSON body into the target type: appDefinition: missing field \`functions\` at line 1 column 2129433` | `✖ Error: Unable to start push to ***` followed by `✖ Error fetching POST  ***/api/deploy2/evaluate_push 400 Bad Request: BadJsonBody: Failed to deserialize the JSON body into the target type: appDefinition: missing field \`functions\` at line 1 column 2129433` |
| URL | https://github.com/mansyar/portofolio-v2/actions/runs/48552097637 | https://github.com/mansyar/portofolio-v2/actions/runs/48553284503 |

The second failure is a repeat data point on the capture push (`805d319`), not a new incident (spec Edge Cases). Because the `deploy` job failed before the webhook step, the Docker image was pushed but neither the Convex schema deploy nor the Coolify redeploy trigger completed — production still serves the pre-Vite-8 code (`272956f`).

### Backend version state

| Evidence | Finding |
| --- | --- |
| Probe `GET https://api.ansyar.dev/version` (re-run this phase) | HTTP 200 with body `unknown` — a self-hosted build string, not a semver; it does not identify a bumped release. |
| RM-7 phase-3 record (`conductor/archive/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md`, Coolify runbook) | The running backend is recorded as the pre-bump, 1.31.2-era image; the bump (backup first, then update only the `convex-backend` Coolify service image) is an owner-operated manual step that had not been performed in that track. |
| No-green-deploy-since evidence | Last green main deploy is `48477521929` (`push` `272956fdb89460afe0b21c4c95eda12d5dc60af0`, `2026-12-10T05:10:40Z`, all jobs ✓) — pre-Vite-8. The only main pushes since (`db70c64`, `805d319`) both failed at `Deploy Convex Schema` (table above; `gh run list` sample below). The backend bump has therefore **not** landed as of the primary verification on 2026-12-10. |
| Last proven pairing | `convex` **1.31.2** (pre-upgrade pin): every main deploy was green through `48477521929`. Current `package.json` carries `convex` **1.51.2** (exact) and `@convex-dev/auth` `^0.0.100`. |
| How the version state was established | Primary-verified facts supplied in the phase brief (2026-12-10) plus the cheap re-runs above. No interactive owner answer is available inside this subagent run; the primary agent recorded the recovery decision autonomously per the spec's approved fallback assumption, leaving the owner flip path explicit (see decision below and Notes). |

### Compatibility conclusion

Client ahead of backend. `convex deploy` from CLI **1.51.2** (via `package.json`) posts an `appDefinition` payload to `POST /api/deploy2/evaluate_push` that the currently running self-hosted backend rejects (`400 Bad Request: BadJsonBody: … appDefinition: missing field 'functions'`). The backend that accepted every deploy through `48477521929` is the 1.31.2-era image. App code, tests, and the Docker build are unaffected (`test` and `build-and-push` were green on both failed runs); only the CLI↔backend deploy pairing is broken. This matches the recorded constraint in `conductor/tech-stack.md` (backend must be bumped before the CLI) and `spec.md` Bug Details.

## `deploy.yml` inventory (`.github/workflows/deploy.yml` as read this phase)

Workflow name: `Build & Deploy`. Env: `DOCKER_IMAGE: ${{ secrets.DOCKERHUB_USERNAME }}/portfolio-v2`.

| Aspect | Current state |
| --- | --- |
| Triggers (top level) | `push` → `branches: [main]`; `pull_request` → `branches: [main]` (base branch); `workflow_dispatch` → no branch filter or inputs. |
| `test` job | No `if:` — runs on every triggering event (push to `main`, pull request to `main` including dependabot branches, manual dispatch from any ref). Steps: checkout, pnpm 12.4.1, Node 24, `pnpm install --frozen-lockfile`, `type-check`, `lint`, `format:check`, `test`, `build`. |
| `build-and-push` job | `needs: test`, gated by `if: github.event_name == 'push'`. With the current push trigger this means push-to-`main` only; note the guard is event-based, not an explicit branch check, and manual dispatch skips it. |
| `deploy` job | `needs: build-and-push`, same `if: github.event_name == 'push'` guard. Steps: install, **Deploy Convex Schema** (`pnpm exec convex deploy --cmd 'echo deployed'`), then **Trigger Coolify Webhook** (`curl -X POST` with `COOLIFY_TOKEN` / `COOLIFY_WEBHOOK_URL` secrets). |
| Concurrency | **None** — no top-level or per-job `concurrency:` anywhere. Superseded PR runs are not cancelled, and concurrent `main` pushes are not serialized or grouped (nothing prevents a newer push from racing an in-flight `convex deploy`). |
| Timeouts | **None** — no `timeout-minutes` on any job; the GitHub Actions default (360 minutes per job) applies. |
| Dependabot / PR run behavior | Dependabot branches open PRs targeting `main`, so they trigger `pull_request` runs: only `test` executes; `build-and-push` and `deploy` are skipped by the `push`-event guard (sample `48552563736` below). GitHub's own platform-managed **Dependabot Updates** runs are separate (`event: dynamic`) and completed successfully. With no `concurrency:` grouping, nothing cancels superseded PR/dependabot runs — at capture time the sampled dependabot PR runs had all completed, but the absence of concurrency/timeouts is the hygiene gap Phase 2 must close. |

`gh run list --limit 20` sample (newest first, abridged):

| Run | Workflow | Event | Head branch | Head SHA | Conclusion |
| --- | --- | --- | --- | --- | --- |
| 48553284503 | Build & Deploy | push | main | `805d319…` | failure |
| 48552563736 | Build & Deploy | pull_request | dependabot/npm_and_yarn/jsdom-31.0.1 | `9a1fac3…` | success |
| 48552543947 | Build & Deploy | pull_request | dependabot/npm_and_yarn/nitro-3.0.1-alpha.2 | `edec48e…` | success |
| 48552537257 | Build & Deploy | pull_request | dependabot/npm_and_yarn/web-vitals-6.2.3 | `5ff6161…` | success |
| 48552516871 | Build & Deploy | pull_request | dependabot/npm_and_yarn/isomorphic-dompurify-4.10.0 | `d8eae45…` | success |
| 48552488089 | Build & Deploy | pull_request | dependabot/npm_and_yarn/minor-and-patch-42a47294f6 | `b2a55ec…` | success |
| 48552113749 | Dependabot Updates | dynamic | main | `db70c64…` | success |
| 48552111395 | Dependabot Updates | dynamic | main | `db70c64…` | success |
| 48552097637 | Build & Deploy | push | main | `db70c64…` | failure |
| 48477521929 | Build & Deploy | push | main | `272956f…` | success (last green main deploy) |

## Recovery decision (FR-2)

Recorded by the primary agent and entered here verbatim per the phase brief, before any workflow edit. **No workflow file was edited in this phase.**

- **Path (b): pin the deploy-step CLI to `convex@1.31.2`** in `.github/workflows/deploy.yml` (`package.json` convex stays 1.51.2; only the workflow deploy invocation is pinned) until the owner bumps the backend per the RM-7 runbook, after which the pin is removed.
- **Rationale:** path (a) backend-first requires an owner Coolify action (manual exception, cannot be executed autonomously); the pin restores the last proven pairing, is a one-line reversible change, and unblocks FR-3/FR-5/FR-7 work.
- **Flip condition:** if the owner bumps the backend before this track merges, the decision flips to (a) and Phase 2 drops the pin instead (the decision record is updated, not silently rewritten — spec Edge Cases).
- **Exact owner steps (path b, post-merge):** (1) follow the RM-7 runbook in `conductor/archive/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md` (backup first, bump the backend image to the 1.51.2-matching release, redeploy the backend service only); (2) verify `convex deploy` succeeds with the unpinned CLI; (3) then remove the workflow pin in a follow-up change.

## Evidence paths

- This file: `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-1.md`
- Failed runs: https://github.com/mansyar/portofolio-v2/actions/runs/48552097637 , https://github.com/mansyar/portofolio-v2/actions/runs/48553284503
- Last green main deploy: https://github.com/mansyar/portofolio-v2/actions/runs/48477521929
- Dependabot PR sample (test-only): https://github.com/mansyar/portofolio-v2/actions/runs/48552563736
- Backend probe: `GET https://api.ansyar.dev/version` → HTTP 200, body `unknown`
- RM-7 runbook / pre-bump backend record: `conductor/archive/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md`

## Deviations

None. Only the phase evidence file was written. `pnpm type-check` installed the locked dependencies into the gitignored `node_modules/` (no tracked file changed; `git status --short` clean after the run).

## Notes

- The recovery decision was recorded by the primary agent autonomously per the spec's approved fallback assumption: this thread was spawned by a control tower and no interactive owner answer is available inside the run. The owner input actually relied on is the primary-verified backend state above (probe result, RM-7 record, and the absence of any green main deploy since `db70c64`), and the flip condition keeps the owner's backend-bump timing authoritative if it lands before merge.
- Captured error text redacts the deployment URL as `***`, exactly as GitHub masks it in `--log-failed` output; the column number (`2129433`) is identical on both failed runs because the payload is unchanged between `db70c64` and `805d319`.
- Two combined `gh` shell invocations exceeded the shell tool's timeout and completed via its background-completion path; their output was collected in full before this file was written. The verification command (`pnpm type-check`) itself ran to completion with exit 0 as recorded above.
- This phase edits no workflow: executing path (b) (the CLI pin) and the `deploy.yml` hardening are Phase 2 (P2.T1/P2.T2).

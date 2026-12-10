# Phase 2 Verification — Harden the workflow and recover the deploy

- Track: `20261211-fix-vite8-production-deploy` — Fix failed Vite 8 production deploy and add post-deploy smoke checks
- Phase: 2 — Harden the workflow and recover the deploy
- Date: 2026-12-11
- Branch: `t3/fix-vite8-production-deploy`
- Base: `d23b2b9e77192e7a98200b187aa08c9870454ff6`
- Head at verification: `13f30113a7af6baa425374c7d9eccb9bbb8b61e7` (`ci(deploy): scope build/deploy to main push and pin convex deploy CLI`; the evidence commit contains this file)
- Result: **verified** (AC-3 run-link half pending-post-merge — see AC-3 sequencing below; not blocked for this sequencing reason)

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | ---: | --- |
| static/unit (attempt 1) | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 1 | `type-check` passed; `lint` and `format:check` passed with 21 pre-existing Biome warnings and 1 info (biome.json schema-version notice), no new findings in the touched YAML; `test` failed flakily: 1 failed / 293 passed of 294 tests (`button.a11y.test.tsx` `TestTimeoutError` in a 5000ms timeout) with 5 `[vitest-pool]` worker-start timeouts; 56 passed / 1 failed of 57 files. No source file was changed in response — the touched file is workflow YAML only. |
| static/unit (attempt 2, retry) | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 0 | `tsc --noEmit` passed; `biome check .` passed (same 21 pre-existing warnings / 1 info as attempt 1); `vitest run`: **62 test files passed, 310 tests passed**. |
| static (YAML) | `python -c "import yaml,sys; yaml.safe_load(open('.github/workflows/deploy.yml')); print('YAML OK')"` | 0 | PyYAML parsed `.github/workflows/deploy.yml` successfully (`YAML OK`). The top-level `on:` key parsing as boolean `True` under YAML 1.1 is expected and not an error. |
| static (grep) | grep for `concurrency:`, `group:`, `cancel-in-progress:`, both explicit `if:` guards, all three `timeout-minutes:`, and `convex@1.31.2` in `.github/workflows/deploy.yml` | 0 | 9 matching lines — see grep evidence below. |

## Grep evidence (`.github/workflows/deploy.yml`)

```text
Line 13: concurrency:
Line 14:   group: ${{ github.workflow }}-${{ github.ref }}
Line 15:   cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}
Line 20:     timeout-minutes: 30
Line 40:     timeout-minutes: 30
Line 41:     if: github.event_name == 'push' && github.ref == 'refs/heads/main'
Line 71:     timeout-minutes: 30
Line 72:     if: github.event_name == 'push' && github.ref == 'refs/heads/main'
Line 86:       # Pinned to the last proven backend pairing (RM-10); remove the pin after the owner bumps the backend per the RM-7 runbook.
Line 88:         run: pnpm dlx convex@1.31.2 deploy --cmd 'echo deployed'
```

- Concurrency (lines 13–15): per-ref group `${{ github.workflow }}-${{ github.ref }}`; `cancel-in-progress` is true only off `main`, so superseded PR/branch runs cancel while a `main` run — and therefore an in-flight main Convex deploy — is queued, never cancelled.
- Explicit main-push guards (lines 41 and 72): `build-and-push` and `deploy` now carry `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`, replacing the previous event-only guard. The `test` job has no `if:` and still runs on all triggering events, so PR/dependabot runs stay test-only because the guarded jobs skip (dependabot test-only behavior also evidenced in Phase 1, run `48552563736`).
- Timeouts (lines 20, 40, 71): `timeout-minutes: 30` on all three jobs (`test`, `build-and-push`, `deploy`).
- Pinned deploy CLI (lines 86–88): the **Deploy Convex Schema** step now runs `pnpm dlx convex@1.31.2 deploy --cmd 'echo deployed'` with the explanatory YAML comment above it; the existing `CONVEX_SELF_HOSTED_URL` / `CONVEX_SELF_HOSTED_ADMIN_KEY` env block is unchanged, and `package.json` was not edited (convex stays 1.51.2 there).
- Everything else in the workflow is unchanged: triggers, `env`, steps, and secrets.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-3 | Workflow hardening in `deploy.yml`: push scoped so build/deploy run only from `main`; PR runs (incl. dependabot branches) test-only; per-ref concurrency that cannot cancel an in-flight main Convex deploy; `timeout-minutes` on every job | Grep evidence above (lines 13–15, 20, 40–41, 71–72); YAML validation exit 0 | **Met** |
| AC-2 | `deploy.yml` greps confirm push scoping to `main` for build/deploy, test-only PR behavior, concurrency, and timeouts on all jobs | Grep evidence above; test-only PR behavior mechanism (unguarded `test` job + guarded `build-and-push`/`deploy`) and Phase 1 dependabot sample run `48552563736` (`test` ✓, build/deploy skipped) | **Met** |
| FR-4 | Recovery verified: a successful main deploy run (all jobs green incl. Convex deploy + webhook) linked in evidence, via the chosen recovery path | Recovery mechanism executed in the workflow (P2.T2 pin); green-run link pending-post-merge — see AC-3 sequencing paragraph | **Pending-post-merge** |
| AC-3 | A successful main deploy run (all jobs green, including Convex deploy) linked in evidence — or a blocked report naming the exact pending owner backend-bump step | AC-3 sequencing paragraph below; no green run is claimed to exist | **Pending-post-merge** (mechanism evidenced) |

### AC-3 sequencing

A green main deploy run can only occur on a push to `main` after this change merges: the `deploy` job is main-push-gated (`if: github.event_name == 'push' && github.ref == 'refs/heads/main'`), and rerunning the old failed jobs would use the old workflow file (without the pin), so neither a rerun nor any run on this branch can produce the recovered deploy. The pin (`pnpm dlx convex@1.31.2 deploy --cmd 'echo deployed'`) restores the pairing proven green through run `48477521929` (Phase 1: every main deploy was green through that pre-Vite-8 run on the 1.31.2-era backend), and the merge push to `main` is what triggers the recovered deploy. The pending owner step that remains is the backend bump + pin removal per the RM-7 runbook steps: (1) follow the RM-7 runbook in `conductor/archive/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md` (backup first, bump the backend image to the 1.51.2-matching release, redeploy the backend service only); (2) verify `convex deploy` succeeds with the unpinned CLI; (3) then remove the workflow pin in a follow-up change. No green run exists yet and none is claimed; AC-3's run-link half is pending-post-merge with the mechanism evidenced, and the phase is not marked blocked for this sequencing reason.

## Evidence paths

- This file: `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-2.md`
- Workflow change: `.github/workflows/deploy.yml` (concurrency lines 13–15; timeouts lines 20/40/71; guards lines 41/72; pin comment + command lines 86–88)
- Phase 1 diagnosis + recovery decision (path (b)): `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-1.md`
- Last proven green pairing: https://github.com/mansyar/portofolio-v2/actions/runs/48477521929
- RM-7 backend bump runbook: `conductor/archive/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md`

## Deviations

None. Only the two files in `Touches` were changed: `.github/workflows/deploy.yml` and this evidence file. `package.json` was not edited (the `convex@1.31.2` pin applies only to the deploy-step CLI invocation via `pnpm dlx`, per the Phase 1 path-(b) decision). The verification suite was retried once after a flaky first attempt (test worker/timeout failures unrelated to the YAML-only change); the retry passed with exit 0 — recorded in the commands table.

## Notes

- YAML validity was confirmed with PyYAML (`yaml.safe_load` → `YAML OK`, exit 0); the YAML 1.1 boolean-`True` reading of the `on:` key is expected and not an error.
- The first verification attempt's failures were environmental/flaky (`TestTimeoutError` in `button.a11y.test.tsx` and five `[vitest-pool]` worker-start timeouts at 57 files / 294 tests discovered); the identical command on retry ran the full suite green (62 files / 310 tests). Lint/format warnings (21) are pre-existing on the base tree and unrelated to this change.
- `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` means superseded PR/branch runs cancel-group by workflow+ref while `main` runs queue and are never cancelled mid-`convex deploy` (spec Edge Cases). Correction (review F4): only an in-progress `main` run is protected from cancellation; a queued (not yet started) `main` run may be superseded by a newer main push.

# Integrated Verification — Fix failed Vite 8 production deploy and add post-deploy smoke checks

- Track: `20261211-fix-vite8-production-deploy`
- Date: 2026-12-11
- Branch: `t3/fix-vite8-production-deploy`
- Base: `main` @ `805d319190b172c2edb5f3017a32b4aa07e3e535`
- Head at verification: `186ca2a` (this record is committed on top)
- Result: **verified** (three run-link halves are pending-post-merge by GitHub sequencing — see Acceptance criteria; `conductor/workflow.md` lists "production deploy outcome" and "Coolify webhook delivery" as configured manual exceptions)

## Commands (primary-run, integrated gate)

| Layer | Command | Exit | Summary |
| --- | --- | ---: | --- |
| unit + coverage | `pnpm test:coverage` | 0 | 62 test files / 310 tests passed. Coverage: **50.51% lines / 36.47% functions** — above the 40/30 ratchet floor (`conductor/workflow.md` coverage gate) and identical to the RM-7 baseline (no `src/` or `convex/` code changed in this track). |
| static | `pnpm type-check` | 0 | `tsc --noEmit` passed (also run per-phase). |
| static | `pnpm lint` | 0 | 21 pre-existing Biome warnings + 1 schema-version info; no new findings in touched files. |
| static | `pnpm format:check` | 0 | Same 21 warnings / 1 info; exit 0. |
| build | `pnpm build` | 0 | Vite client + SSR + Nitro environments built successfully (pre-existing chunk-size/dynamic-import warnings only). |
| static (YAML) | `python -c "import yaml; yaml.safe_load(...)"` on both workflow files | 0 | `.github/workflows/deploy.yml` and `.github/workflows/smoke.yml` both parse. |

Phase gates additionally recorded, per phase: Phase 1 `pnpm type-check` (x2, primary-verified);
Phase 2 full `type-check && lint && format:check && test` (attempt 1 flaky test timeouts,
identical retry exit 0, 310 tests); Phase 3 full gate incl. `build` exit 0 (310 tests).
Evidence: `verification/phase-1.md`, `verification/phase-2.md`, `verification/phase-3.md`.

## Implementation diff (vs base, excluding conductor track scaffolding)

| File | Change |
| --- | --- |
| `.github/workflows/deploy.yml` | Per-ref concurrency (`cancel-in-progress` false on `main`), explicit `push && ref == refs/heads/main` guards on `build-and-push`/`deploy`, `timeout-minutes: 30` on all jobs, deploy step pinned to `pnpm dlx convex@1.31.2 deploy` with RM-10/RM-7 comment. |
| `.github/workflows/smoke.yml` | New: hourly cron + `workflow_dispatch`, read-only GET assertions (homepage 200 + ansyar.dev canonical + no `ansyar-world.top`, sitemap/feed 200, robots sitemap line, storage spot-check), `timeout-minutes: 10`, `issues: write`, marker-title deduped issue-on-failure and comment+close-on-recovery. |
| `conductor/workflow.md` | Deployment section: explicit guard + pinned command; new bullets for trigger scoping/run hygiene, deploy CLI pin, smoke checks, backend-before-client rule. |
| `conductor/tech-stack.md` | Commands table Convex deploy (prod) row + Constraints pairing bullet updated with the CI pin. |

No `src/`, `convex/`, or `package.json` changes — the recovery is workflow-only, per the Phase 1 path-(b) decision.

## Acceptance criteria (integrated)

| ID | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC-1 | Phase-1 evidence: diagnosis table + backend version + compatibility conclusion + recovery path + workflow inventory | **Met/partial with recorded deviation — owner confirmation pending** | `verification/phase-1.md` (both failed runs verbatim `appDefinition: missing field 'functions'`; probe `unknown`; RM-7 record; last green `48477521929`; inventory incl. no concurrency/timeouts) |
| AC-2 | `deploy.yml` hardening greps (main scoping, test-only PRs, concurrency, timeouts) | **Met** | `verification/phase-2.md` grep evidence; primary-reviewed diff `13f3011` |
| AC-3 | Successful main deploy run linked, or blocked/pending owner step named | **Pending-post-merge** (mechanism evidenced) | Pin restores the pairing proven green through `48477521929`; a green run can only occur on the merge push to `main` (deploy job is main-push-gated; reruns execute the old workflow). Remaining owner step: RM-7 backend bump, then pin removal. Production deploy outcome is a configured manual exception in `conductor/workflow.md`. |
| AC-4 | `smoke.yml` valid; hourly cron + dispatch; manual dispatch run green | **Pending-post-merge** (run half) | YAML valid, triggers/timeout grepped; local live assertions all passed (Phase 3 evidence); branch-ref dispatch attempt verbatim `HTTP 404: workflow smoke.yml not found on the default branch`. First hourly run on `main` proves the run half. |
| AC-5 | Dedupe logic present; verification run creates no duplicate issue | **Pending-post-merge** (run half; logic evidenced) | Search-before-create/comment/close by marker title in `smoke.yml` lines 54–80; no run occurred pre-merge, so no issue exists yet to duplicate. Failure path deliberately not exercised against the real repo. |
| AC-6 | Docs updated; full gate green incl. build at final phase | **Met** | `conductor/workflow.md` Deployment + `conductor/tech-stack.md` updated (Phase 3, `eed6fe4`); integrated gate above exit 0 across type-check/lint/format/test/build + coverage |
| FR-1..FR-7 | (see spec) | Met/partial with recorded deviation — owner confirmation pending for FR-1/FR-2 (see AC-1); otherwise Met except AC-3/AC-4/AC-5 run halves above | Phase evidence files |

## Deviations carried into review

1. **Recovery decision recorded autonomously** (Phase 1): the spec's P1.T2 asked for owner input via the primary agent; this run was tower-spawned with no interactive owner channel, so the primary recorded path (b) — pin deploy CLI to `convex@1.31.2` — with rationale, flip condition, and exact owner steps, per the spec's approved fallback. Backend bump had provably not landed (probe + no green deploy since `db70c64`).
2. **Sequencing pendings**: AC-3 run link and AC-4/AC-5 dispatch runs can only exist post-merge (GitHub default-branch dispatch rule; main-push-gated deploy). Recorded verbatim in phase evidence, never claimed as existing.
3. **Branch name**: work executes on `t3/fix-vite8-production-deploy` (tower worktree) instead of the planned `fix/...` name; `metadata.branch`, plan, and index updated to match (same tip lineage from `805d319`).

## Notes

- Phase 2 first full-suite attempt failed flakily (worker-start timeouts + one a11y test timeout, YAML-only change); identical retry passed 310/310. Phase 3 and integrated runs passed first-try. Flakiness is environmental, not introduced by this track (no test or app code touched).
- 21 Biome warnings are pre-existing on the base tree in untouched app files.

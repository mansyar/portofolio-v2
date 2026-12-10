# Fix failed Vite 8 production deploy and add post-deploy smoke checks — Implementation Plan

> **Branch:** `t3/fix-vite8-production-deploy`
> **Base:** `main` @ `805d319190b172c2edb5f3017a32b4aa07e3e535`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Diagnose and decide the recovery path

- **Goal:** Root cause pinned with evidence (failed logs, backend version,
  workflow inventory) and a recorded recovery decision made with owner input.
- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1
- **Touches:** `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-1.md`
- **Verification:** `pnpm type-check` (sanity: tree unchanged expected green)
- **Status:** verified

- [x] **P1.T1: Diagnosis inventory** — covers: FR-1 — extract the failed-run evidence (`gh run view 48552097637 --log-failed`, plus the capture-push run on 805d319), inventory `.github/workflows/deploy.yml` (triggers per job, branch filters, concurrency, timeouts) and dependabot-branch/PR run behavior, and record the table in phase evidence
- [x] **P1.T2: Recovery decision** — covers: FR-2 — obtain the current production backend version and bump timing from the owner via the primary agent (question tool), decide backend-first vs deploy-step CLI pin, and record the decision, rationale, and exact owner steps (if any) in phase evidence before any workflow edit

**Result:** verified
**Checkpoint:** eeab8e4
**Evidence:** conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-1.md

## Phase 2: Harden the workflow and recover the deploy

- **Goal:** `deploy.yml` scoped/guarded per FR-3 and a successful main
  deploy run evidenced (or a blocked report naming the pending owner step).
- **Depends on:** Phase 1
- **Covers:** FR-3, FR-4, AC-2, AC-3
- **Touches:** `.github/workflows/deploy.yml`,
  `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P2.T1: Workflow hardening** — covers: FR-3 — scope the push trigger to `main` for build/deploy jobs, limit PR/dependabot-branch runs to the test job (`if:` conditions on build/deploy), add per-ref concurrency that cannot cancel an in-flight main Convex deploy, and set `timeout-minutes` on every job; validate YAML and record grep evidence
- [x] **P2.T2: Recovery execution and verification** — covers: FR-4 — execute the Phase 1 decision (pin the deploy-step CLI if path (b); confirm the owner backend bump if path (a)), rerun/retrigger the main deploy (failed-job rerun on 48552097637 or a fresh push), and record the successful run link (all jobs green incl. Convex deploy + webhook) in phase evidence — or report blocked with the exact pending owner step

**Result:** verified (AC-3 run-link half pending-post-merge: mechanism evidenced, green main run link pending-post-merge, same annotation style as Phase 3 below)
**Checkpoint:** 6439acb
**Evidence:** conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-2.md

## Phase 3: Smoke workflow and deployment docs

- **Goal:** Hourly smoke checks with deduped issue-on-failure are live and
  dispatch-verified; deployment docs record the new guards and sequencing rule.
- **Depends on:** Phase 2
- **Covers:** FR-5, FR-6, FR-7, AC-4, AC-5, AC-6
- **Touches:** `.github/workflows/smoke.yml`, `conductor/workflow.md`, `conductor/tech-stack.md`,
  `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-3.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P3.T1: Smoke workflow** — covers: FR-5 — create `.github/workflows/smoke.yml` with hourly cron + `workflow_dispatch`, read-only assertions (homepage 200 + ansyar.dev canonical and no `ansyar-world.top`, sitemap/feed 200, robots sitemap line, storage spot-check extracted from homepage HTML), and a job timeout
- [x] **P3.T2: Failure dedupe and dispatch verification** — covers: FR-6 — implement search-before-create issue handling on failure (marker title; comment on the existing open issue instead of duplicating; comment/resolve on the next passing run), then trigger a manual dispatch run and record its green result and the no-duplicate-issue evidence
- [x] **P3.T3: Deployment docs and final verification** — covers: FR-7 — update the deployment documentation in `conductor/workflow.md` (and `conductor/tech-stack.md` if applicable) with trigger scoping, smoke schedule, and the backend-before-client sequencing rule; run the full Phase 3 Verification and record results in phase evidence

**Result:** verified (P3.T2 dispatch-run half pending-post-merge: GitHub 404s branch-ref dispatch pre-merge, recorded verbatim in phase evidence)
**Checkpoint:** 156e8da
**Evidence:** conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-3.md

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 3
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** - covers: <finding ID>
-->

## Phase R1: Review Fixes

- **Goal:** Resolve review findings F1–F6 from `review.md` round 1.
- **Depends on:** Phase 3
- **Covers:** F1, F2, F3, F4, F5, F6
- **Touches:** `.github/workflows/smoke.yml`, `conductor/workflow.md`, `conductor/tracks/20261211-fix-vite8-production-deploy/plan.md`, `conductor/tracks/20261211-fix-vite8-production-deploy/verification/integrated.md`, `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-2.md`
- **Verification:** YAML parse of both workflows; live smoke assertion mirror incl. same-tag canonical grep and synthetic wrong-canonical negative test; `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **R1.T1: Bind canonical assertion to one tag (F1)** — covers: F1
- [x] **R1.T2: Pending-post-merge annotations and manual-exception registration (F2)** — covers: F2
- [x] **R1.T3: Downgrade AC-1/FR-1/FR-2 wording in integrated evidence (F3)** — covers: F3
- [x] **R1.T4: Correct pending-cancellation wording (F4)** — covers: F4
- [x] **R1.T5: Curl timeouts and smoke concurrency serialization (F5, F6)** — covers: F5, F6

**Result:** verified
**Checkpoint:** 5baf55d
**Evidence:** conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-R1.md

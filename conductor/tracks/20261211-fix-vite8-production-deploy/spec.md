# Fix failed Vite 8 production deploy and add post-deploy smoke checks — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Recover the failed Vite 8 production deploy and make this failure class
loud: diagnose the client↔backend incompatibility that broke `convex
deploy`, choose and execute the recovery path with the owner, harden
`deploy.yml` trigger/concurrency/timeout scoping, and add scheduled smoke
checks that open a deduped issue on failure. Promoted from roadmap RM-10
(bug, high), captured from the RM-7 merge fallout.

## Problem / Motivation

PR #23's CI checks passed (including the Docker build), but the main-push
deploy run 48552097637 failed at "Deploy Convex Schema": test ✓,
build-and-push ✓, deploy ✗ — `convex deploy` from client 1.51.2 posts an
`appDefinition` payload the current self-hosted backend rejects
(`400 Bad Request: BadJsonBody: Failed to deserialize ... missing field
'functions'`). Production still serves the pre-Vite-8 code (272956f) while
`main` is at the Vite 8 merge. There is no post-deploy verification, so
this class of silent non-deploy was only found by manual inspection days
later.

## Goals & Success Metrics

- **Goal:** A green main deploy (test + build/push + Convex deploy +
  webhook) evidenced by run links, a hardened workflow, and hourly smoke
  checks that fail loudly in GitHub issues.
- **Metric:** Successful deploy run on the recovery merge/push; smoke
  workflow dispatch run green; doctor/status clean; no duplicate smoke
  issues.

## Scope

### In Scope

- Diagnosis from run 48552097637 logs (and the follow-up capture-push run):
  exact failing step/error, owner-confirmed current backend version, and
  the compatibility conclusion.
- Recovery decision (backend-first vs deploy-step CLI pin) made with owner
  input, then executed.
- `deploy.yml` hardening: push trigger scoping to `main` for
  build/deploy, PR/dependabot runs limited to tests, per-ref concurrency,
  job timeouts.
- Recovery verification: a successful main deploy run linked in evidence.
- New `.github/workflows/smoke.yml`: hourly cron + manual dispatch,
  homepage/sitemap/feed/robots/storage assertions, deduped issue on
  failure.
- Deployment docs (`conductor/workflow.md`, `conductor/tech-stack.md` as
  applicable) updated with trigger scoping, smoke schedule, and the
  backend-before-client sequencing rule.

### Out of Scope

- Application feature changes (unless diagnosis proves an app-side cause).
- The Coolify backend image bump mechanics themselves beyond the decision
  point — the bump is executed/confirmed by the owner (manual exception)
  per the RM-7 runbook; this track verifies the resulting deploy.
- Changing Dependabot grouping/cadence (RM-7 config stands).
- Cancelling GitHub's own "Dependabot Updates" runs (they complete
  successfully on their own; the hardening targets this repo's workflow).

## Bug Details

- **Reproduction steps:**
  1. Merge PR #23 (Vite 8 + convex 1.51.2) to `main` — done (`db70c64`).
  2. Observe deploy run 48552097637: test ✓, build-and-push ✓, deploy ✗.
  3. Failed log, "Deploy Convex Schema" step:
     `Error fetching POST ***/api/deploy2/evaluate_push 400 Bad Request:
     BadJsonBody: Failed to deserialize the JSON body into the target
     type: appDefinition: missing field 'functions'`.
- **Expected behavior:** Push to `main` deploys code + Convex schema to
  production successfully (as every run before db70c64 did).
- **Actual behavior:** Convex deploy fails on payload incompatibility
  between the new CLI (from convex 1.51.2) and the running self-hosted
  backend; the Docker image was pushed but the schema deploy (and the
  subsequent webhook step in the same job) did not complete.
- **Root-cause hypothesis:** Client ahead of backend — convex 1.51.2's
  deploy payload (`appDefinition` with `functions`) is not understood by
  the backend version currently running in Coolify. Secondary hygiene
  issues: deploy workflow triggers/concurrency let dependabot-branch runs
  pile up as long-lived `in_progress` entries, and no smoke check exists
  to detect a non-deploy.
- **Regression test:** The recovery itself is the regression check — a
  green main deploy run (all jobs) after the fix sequence, plus a green
  smoke dispatch run. Workflow greps pin the hardening (branches,
  concurrency, timeouts) so it cannot silently regress.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Diagnosis recorded in phase evidence: failed job/step/error verbatim, owner-confirmed current production backend version, compatibility conclusion, and a `deploy.yml` inventory (triggers per job, branch filters, concurrency, timeouts, dependabot-branch run behavior) | must |
| FR-2 | Recovery decision recorded before fixes: (a) bump backend first, then redeploy with client 1.51.2, or (b) pin the deploy-step CLI to a backend-compatible version until the bump. The decision is made with owner input (backend version + bump timing) via the primary agent while running this track; under (b), `package.json` convex stays 1.51.2 and only the workflow CLI invocation is pinned | must |
| FR-3 | Workflow hardening in `.github/workflows/deploy.yml`: push trigger scoped so build/deploy jobs run only from `main`; PR runs (including dependabot branches) run tests only; per-ref concurrency that cancels superseded runs where safe; `timeout-minutes` on every job | must |
| FR-4 | Recovery verified: a successful main deploy run (test, build-and-push, Convex deploy, webhook steps all green) linked in evidence, achieved via rerun of the failed job or a fresh push after the fix sequence. If the owner backend bump is still pending at track end, the track reports blocked with the exact owner step instead of claiming recovery | must |
| FR-5 | Smoke workflow `.github/workflows/smoke.yml`: hourly cron plus `workflow_dispatch`; asserts homepage 200 with canonical on ansyar.dev (and no `ansyar-world.top`), `/sitemap.xml` 200, `/feed.xml` 200, robots.txt sitemap line on ansyar.dev, and a storage spot-check (first `api.ansyar.dev/api/storage` URL extracted from the homepage returns 200); job timeout set; checks are read-only | must |
| FR-6 | Smoke failure handling: a failing run opens a deduped GitHub issue (search open issues by the marker title first; comment on the existing issue instead of duplicating); a passing run after failures comments on/resolves that issue per the same marker | must |
| FR-7 | Docs: `conductor/workflow.md` deployment documentation (and `tech-stack.md` if applicable) records trigger scoping, the smoke schedule, and the backend-before-client upgrade sequencing rule | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No application feature code changes unless diagnosis proves an app-side cause |
| NFR-2 | Workflow changes are verified by actual runs (linked), not inspection alone; smoke checks use only read-only GET/HEAD requests and `GITHUB_TOKEN` issue writes |
| NFR-3 | No new dependencies beyond GitHub Actions built-ins/`gh` already present on runners |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Phase-1 evidence contains the diagnosis table: failed job/step/error, owner-confirmed backend version, compatibility conclusion, chosen recovery path, and the deploy.yml inventory | FR-1, FR-2 |
| AC-2 | `deploy.yml` greps confirm push scoping to `main` for build/deploy, test-only PR behavior (evidenced by a dependabot/PR run's job list), concurrency, and timeouts on all jobs | FR-3 |
| AC-3 | A successful main deploy run (all jobs green, including Convex deploy) is linked in evidence — or a blocked report names the exact pending owner backend-bump step | FR-4 |
| AC-4 | `smoke.yml` is valid, hourly cron + dispatch present, and a manual dispatch run completes green with its assertions evidenced | FR-5 |
| AC-5 | Dedupe logic present (search-before-create by marker title) and the verification run creates no duplicate issue | FR-6 |
| AC-6 | Deployment docs updated; any touched application code passes the full workflow gate (type-check/lint/format/test, build at final phase) | FR-7 |

## Edge Cases

- Backend bump timing: if the owner bumps the backend mid-track, the
  recovery path may flip from CLI-pin to backend-first; the decision
  record is updated, not silently rewritten.
- Concurrency cancel-in-progress must never cancel a main deploy that is
  the current production release candidate mid-`convex deploy`; grouping
  is per workflow + ref with main runs serialized or exempted as the
  inventory dictates.
- Smoke storage spot-check must tolerate a homepage with no storage URLs
  (fail loudly with a clear message rather than pass vacuously).
- Smoke cron during an in-flight deploy may transiently fail; the dedupe
  issue flow (comment/resolve on recovery) absorbs the flap.
- The capture-push deploy run (805d319) failing at the same step is a
  second data point, not a new incident.

## Dependencies

- **Tracks:** RM-7 (`20261210-vite8-convex-upgrades-dependabot`) — complete
  and merged; its phase-3 evidence contains the backend bump runbook.
- **External:** owner input on the current Coolify backend version and
  bump timing (Phase 1 decision gate); GitHub Actions run access via `gh`.

## Open Questions & Assumptions

- **Assumption:** the production backend version is older than the
  `appDefinition` payload era and can be bumped via the RM-7 Coolify
  runbook (backup first) without data-loss risk; the owner confirms the
  exact version and timing in Phase 1.
- **Assumption:** pinning the deploy-step CLI (path b) is acceptable
  temporarily even though `package.json` carries convex 1.51.2, if the
  backend bump cannot happen immediately.
- **Assumption:** GitHub's own "Dependabot Updates" workflow runs are
  platform-managed, complete successfully, and need no action from this
  repo beyond not multiplying our own workflow runs on dependabot
  branches.

## References

- Failed deploy run 48552097637 (job deploy, "Deploy Convex Schema" step)
- Roadmap RM-10 (`conductor/roadmap.md`); capture commit `805d319`
- `conductor/archive/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md`
  (backend bump runbook)
- `.github/workflows/deploy.yml`

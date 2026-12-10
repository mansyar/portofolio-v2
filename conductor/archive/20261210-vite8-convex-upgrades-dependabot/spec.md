# Plan Vite 8 / Convex upgrades and add dependency-update automation — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Add dependency-update automation, land the current patch/minor backlog, and
attempt both major upgrade lines in-repo: the Vite 8 / TanStack Start stack
and the Convex client companions — with per-phase hard-stop gates and a
runbook for the owner-managed production Convex backend bump. Promoted from
roadmap RM-7 (chore, medium).

## Problem / Motivation

There is no dependency-update automation, and drift has accumulated:
`@tanstack/react-router` 1.144.0 and `@tanstack/react-start` 1.145.3 are
exact-pinned well behind latest, Vite is ^7.3.7, `nitro` is pinned to
`3.0.1-alpha.1`, `convex` is exact-pinned at 1.31.2, and many patch/minor
updates are outstanding. TanStack Start ≥1.169 (first stable) requires
Vite ≥8 and Node ≥22.12, and removes APIs (`useSession`,
`.inputValidator()`, `@tanstack/nitro-v2-vite-plugin`) that a pre-implementation
grep confirms this codebase does not use; Node 24 already satisfies the
engine gate in CI and Docker. Without automation, this backlog recurs.

## Goals & Success Metrics

- **Goal:** Dependabot keeps patch/minor current automatically; the backlog
  is cleared; the Vite 8 stack and Convex client bump land behind full
  gates (or stop honestly with evidence); the backend bump is a written
  owner runbook.
- **Metric:** `pnpm outdated` shows no in-range patch/minor remaining after
  the sweep; `package.json` shows vite ^8 and react-start ≥1.169 on one
  coherent `@tanstack/*` snapshot; every phase gate (incl. Docker build)
  exits 0 or the phase reports blocked with evidence.

## Scope

### In Scope

- `.github/dependabot.yml` (npm ecosystem, weekly, grouped minor/patch,
  majors individual, no auto-merge).
- Patch/minor sweep within existing semver ranges, including a gated
  nitro alpha→rc evaluation and disposition of the deprecated
  `@types/dompurify` stub.
- Vite 8 stack upgrade: vite ^8, `@tanstack/react-start` latest stable,
  the whole `@tanstack/*` router/start family moved coherently to that
  release's pinned snapshot, plugin compatibility (`@vitejs/plugin-react`,
  `@tailwindcss/vite`, `vite-tsconfig-paths`), Vite 8 config migration.
- Convex client upgrade: `convex` to latest compatible 1.x with
  `@convex-dev/auth`, `@convex-dev/react-query`, and `convex-test` aligned;
  deprecated-API fallout fixed if any.
- `conductor/tech-stack.md` planned-modernization section updated
  (post-upgrade versions, dependabot policy, backend bump runbook pointer).

### Out of Scope

- The production Convex backend image bump itself (Coolify-managed,
  outside this repo) — delivered as a runbook for the owner post-merge.
- Auto-merging dependabot PRs.
- Application feature changes beyond what the upgrades force.
- Downgrading or pinning around a failing major silently — failures stop
  and report (FR-6).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | `.github/dependabot.yml` exists and is valid: npm ecosystem at `/`, weekly schedule, minor+patch updates grouped into few PRs, major updates as individual PRs, a sensible open-PR limit, and no auto-merge configuration | must |
| FR-2 | Patch/minor sweep lands behind the full gate: in-range updates applied via `pnpm update`; nitro alpha→rc adopted only if type-check/lint/format/test/build/Docker all stay green (otherwise alpha kept with rationale recorded); deprecated `@types/dompurify` stub removed or replaced if nothing depends on it | must |
| FR-3 | Vite 8 stack: `vite` ^8.x; `@tanstack/react-start` latest stable (≥1.169); the entire `@tanstack/*` router/start family moved coherently to that release's pinned sibling snapshot (exact-pin style preserved where already used); plugin compat verified; removed-API usages re-verified zero; Vite 8 breaking config changes fixed in `vite.config.ts` as needed | must |
| FR-4 | Convex: `convex` bumped to latest compatible 1.x with `@convex-dev/auth`, `@convex-dev/react-query`, and `convex-test` aligned to compatible versions; any deprecated-API fallout fixed; the production backend image bump documented as an owner runbook (backup → bump Coolify backend image → `convex deploy` → smoke), recorded as a post-merge manual exception | must |
| FR-5 | Docs: `conductor/tech-stack.md` planned-modernization section reflects the post-upgrade state — current versions, dependabot policy, and the backend bump runbook reference/steps | must |
| FR-6 | Hard stops: a phase that cannot reach green after documented attempts reports `blocked` with evidence (commands, lockfile diff summary, failing layer) and stops; no force-merge, no half-migrated PR presented as ready; rollback is by phase checkpoint on the branch | must |
| FR-7 | Every dependency-touching phase includes `docker build -f docker/Dockerfile .` in its verification (workflow rule for `package.json`-touching changes), plus the standard type-check/lint/format/test gate and build at the final phase | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Version coherence over floating: TanStack family moves as one snapshot (the project's existing exact-pin style), reviewed via lockfile diff — no partial family bumps |
| NFR-2 | Environment gates checked before bumps: Node ≥22.12 everywhere builds run (currently 24 in CI and Docker — re-verify, don't assume) |
| NFR-3 | No application behavior changes beyond what the upgrades force; SSR smoke evidence required for the Vite 8 phase (built server serves `/`) |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | `.github/dependabot.yml` is present and valid (weekly, grouped minor/patch, individual majors, PR limit set, no auto-merge) | FR-1 |
| AC-2 | Post-sweep `pnpm outdated` shows no remaining in-range patch/minor (each remainder justified in evidence); nitro disposition (rc adopted or alpha kept) recorded with gate results | FR-2 |
| AC-3 | `package.json` shows vite ^8.x and `@tanstack/react-start` ≥1.169 with the router/start family on one coherent snapshot (evidence: `pnpm list` for the family) | FR-3 |
| AC-4 | Vite 8 phase evidence: full gate green including `docker build` and a built-server smoke check (`GET /` 200) | FR-3, FR-7 |
| AC-5 | `convex` at latest compatible 1.x with companions aligned; full gate green including Docker build | FR-4, FR-7 |
| AC-6 | `tech-stack.md` modernization section reflects post-upgrade versions, dependabot policy, and the backend bump runbook (backup first) | FR-5 |
| AC-7 | Every phase either exits its full verification at 0 or stops with a blocked report carrying evidence — no silent partial upgrade | FR-6 |

## Edge Cases

- Lockfile skew: bumping react-start without its pinned siblings causes
  subtle runtime skew — the family moves together or not at all.
- Nitro rc adoption could change server output shape; the Docker build
  and SSR smoke are the arbiters, and alpha remains the fallback.
- Convex client newer than the self-hosted backend: CI's `convex deploy`
  against the production backend is the compatibility proof post-merge;
  locally, type-check/tests plus a documented version matrix are the
  in-track evidence, and the runbook sequences backend bump before/with
  deploy.
- A major bump that only fails in Docker (host green, image red) is a
  hard stop, per the workflow's container warning.

## Dependencies

- **Tracks:** none.
- **External:** npm registry access for updates; Docker for image-build
  verification; owner Coolify access post-merge for the backend bump
  (manual exception, FR-4).

## Open Questions & Assumptions

- **Assumption (owner decision):** both majors are attempted in-track
  (not plan-only), gated by FR-6 hard stops per phase.
- **Assumption:** TanStack exact-pin style is preserved for the
  router/start family (coherent snapshot), relaxed only if upstream
  publishing requires otherwise.
- **Assumption:** the production Convex backend runs a Coolify-managed
  `convex-backend` image outside this repo (no in-repo compose service);
  bumping it is the owner's post-merge runbook step.
- **Assumption:** Node stays at 24 in CI and Docker (≥22.12 gate already
  met; re-verified in Phase 2 inventory).

## References

- Roadmap RM-7 (`conductor/roadmap.md`)
- TanStack Start migration guide (react-start ≥1.169: Vite 8 required,
  removed APIs list)
- `conductor/workflow.md` — Verification Strategy (Docker build rule for
  `package.json` changes), `conductor/tech-stack.md` (planned
  modernization)

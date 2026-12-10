# Plan Vite 8 / Convex upgrades and add dependency-update automation — Implementation Plan

> **Branch:** `t3/vite8-convex-upgrades-dependabot`
> **Base:** `main` @ `272956fdb89460afe0b21c4c95eda12d5dc60af0`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Dependabot configuration and patch/minor sweep

- **Goal:** Automation configured and the in-range backlog cleared behind
  the full gate plus a Docker image build.
- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2
- **Touches:** `.github/dependabot.yml`, `package.json`, `pnpm-lock.yaml`,
  `conductor/tracks/20261210-vite8-convex-upgrades-dependabot/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && docker build -f docker/Dockerfile .`
- **Status:** verified

- [x] **P1.T1: Dependabot configuration** — covers: FR-1 — create `.github/dependabot.yml` for npm at `/`: weekly schedule, minor/patch grouped, majors individual, open-PR limit set, no auto-merge
- [x] **P1.T2: Patch/minor sweep** — covers: FR-2 — run `pnpm update` within existing ranges; evaluate nitro alpha→rc (adopt only if the full gate incl. Docker stays green, else keep alpha with rationale); disposition the deprecated `@types/dompurify` stub (remove if nothing depends on it)
- [x] **P1.T3: Sweep verification** — covers: FR-2, FR-7 — run the Phase 1 Verification exactly as written (including the Docker build), re-run `pnpm outdated` and record remainders/justifications in phase evidence

**Result:** verified (implementer chain attempts failed on host contention; primary re-run exit 0 and independent verifier pass, attempt 2)
**Checkpoint:** e39d196
**Evidence:** conductor/tracks/20261210-vite8-convex-upgrades-dependabot/verification/phase-1.md

## Phase 2: Vite 8 and TanStack Start stack

- **Goal:** Vite ^8 with react-start ≥1.169 on one coherent `@tanstack/*`
  snapshot, green gate + Docker build + SSR smoke — or an evidence-backed
  blocked report.
- **Depends on:** Phase 1
- **Covers:** FR-3, FR-6, FR-7, AC-3, AC-4, AC-7
- **Touches:** `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `docker/Dockerfile`,
  `.github/workflows/`, `src/`,
  `conductor/tracks/20261210-vite8-convex-upgrades-dependabot/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .`
- **Status:** verified

- [x] **P2.T1: Upgrade inventory** — covers: FR-3 — re-verify environment gates (Node ≥22.12 in CI/Dockerfiles/workflows), grep for removed APIs (`useSession`, `.inputValidator()`, `@tanstack/nitro-v2-vite-plugin`) across `src/`/`convex/`/config, and record the target coherent `@tanstack/*` snapshot (latest react-start + its pinned siblings) and plugin compat versions in phase evidence before bumping anything
- [x] **P2.T2: Coherent family bump** — covers: FR-3 — bump `vite` to ^8.x and the `@tanstack/*` router/start family together to the inventoried snapshot (preserving exact-pin style), align `@vitejs/plugin-react`, `@tailwindcss/vite`, and `vite-tsconfig-paths` as required, and apply any Vite 8 breaking config changes in `vite.config.ts`; review the lockfile diff for family coherence (no skipped siblings)
- [x] **P2.T3: Gate, Docker, and SSR smoke** — covers: FR-3, FR-6, FR-7 — run the Phase 2 Verification exactly as written (including Docker build), then smoke the built app (preview/boot the built server and record `GET /` status plus a server-function-backed route); on failure after documented attempts, stop and report blocked with evidence instead of forcing

**Result:** verified (implementer chain exit 0 ×2 + SSR smoke; independent verifier pass, attempt 1)
**Checkpoint:** 48bfbd1
**Evidence:** conductor/tracks/20261210-vite8-convex-upgrades-dependabot/verification/phase-2.md

## Phase 3: Convex bump, backend runbook, and docs

- **Goal:** Convex client + companions at latest compatible versions behind
  the full gate, with the Coolify backend bump written as an owner runbook
  and tech-stack modernization updated.
- **Depends on:** Phase 2
- **Covers:** FR-4, FR-5, FR-6, FR-7, AC-5, AC-6, AC-7
- **Touches:** `package.json`, `pnpm-lock.yaml`, `convex/`, `conductor/tech-stack.md`,
  `conductor/tracks/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build && docker build -f docker/Dockerfile .`
- **Status:** verified

- [x] **P3.T1: Convex client bump** — covers: FR-4 — bump `convex` to the latest compatible 1.x and align `@convex-dev/auth`, `@convex-dev/react-query`, and `convex-test` to compatible versions; fix any deprecated-API fallout surfaced by type-check/tests
- [x] **P3.T2: Compat verification** — covers: FR-4, FR-6, FR-7 — run the Phase 3 Verification exactly as written (including Docker build and coverage gate); record the client↔backend compatibility evidence available in-track (local/CI deploy path) and any blocked findings with evidence
- [x] **P3.T3: Backend runbook and docs** — covers: FR-4, FR-5 — write the Coolify backend bump runbook in phase evidence (backup/export first → bump `convex-backend` image → `convex deploy` → smoke checks, with rollback note) and update the planned-modernization section of `conductor/tech-stack.md` to the post-upgrade versions and dependabot policy; final verification results recorded

**Result:** verified (implementer chain exit 0 incl. Docker + coverage gate green; independent verifier pass, attempt 1)
**Checkpoint:** d79f62c
**Evidence:** conductor/tracks/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 3
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** — covers: <finding ID>
-->

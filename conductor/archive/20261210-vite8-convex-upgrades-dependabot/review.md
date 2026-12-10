# Review: Plan Vite 8 / Convex upgrades and add dependency-update automation

- **Track:** `20261210-vite8-convex-upgrades-dependabot`
- **Type:** `chore`
- **Branch:** `t3/vite8-convex-upgrades-dependabot`
- **Range:** `272956fdb89460afe0b21c4c95eda12d5dc60af0..15782cf`
- **Date:** `2026-12-10`
- **Verdict:** `PASS WITH FINDINGS`

## Summary

Dependency-maintenance track reviewed read-only against spec, plan, phase evidence, and the final diff. All FR/AC/NFR requirements are covered with independent verification (per-phase verifiers + integrated run at `ea4971c`, reused because only `conductor/tech-stack.md` changed after it). Two Low findings remain — an error-fallback message edge/style issue and stale prose in adjacent tech-stack sections — both mechanical and fixed via the trivial-fix fast path (round 1). No Critical/High/Medium findings; no `needs` (no permission-blocked commands).

## Verification

Checks reused from `verification/integrated.md` (commit `ea4971c`): zero non-`conductor/` diff between `ea4971c..15782cf`, so results stand.

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | integrated.md (chain exit 0) |
| lint | `pnpm lint` | pass | integrated.md (chain exit 0) |
| format | `pnpm format:check` | pass | integrated.md (chain exit 0) |
| test | `pnpm test` | pass (310/310, 62 files) | integrated.md |
| coverage | `pnpm test:coverage` | pass (lines 50.51% / functions 36.47% vs ratchet 40/30) | integrated.md |
| build | `pnpm build` + `docker build -f docker/Dockerfile .` | pass (docker `sha256:a72af758…`) | integrated.md |
| SSR smoke | boot `.output/server/index.mjs` on port 4319, GET `/`, `/feed.xml` | pass (200/200) | integrated.md |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 / AC-1 | P1.T1 | `.github/dependabot.yml` (weekly, grouped minor/patch, limit 5, no auto-merge); phase-1 verifier pass | covered |
| FR-2 / AC-2 | P1.T2 | sweep applied (`b91ea39`), `@types/dompurify` removed, nitro alpha kept w/ rationale; `pnpm outdated` final snapshot 11 rows all justified | covered |
| FR-3 / AC-3, AC-4 | P2.T1–P2.T3 | vite `^8.4.2`, react-start `1.170.1` exact snapshot; chain ×2 + Docker + SSR smoke; phase-2 verifier pass | covered |
| FR-4 / AC-5 | P3.T1–P3.T3 | convex `1.51.2` exact, auth `^0.0.100`, convex-test `0.0.76`; auth 2.x rejection documented; Coolify runbook in phase-3 evidence (owner-operated, by design) | covered (client side) |
| FR-5 / AC-6 | P3.T3 + doc-sync | tech-stack modernization rows + Dependabot row; F-2 fixes remaining stale prose | covered* |
| FR-6 / AC-7 | P1.T3, P2.T3, P3.T2 | full gate incl. Docker on every dependency phase; coverage ratchet green; no silent partial upgrade | covered |
| FR-7 | all phases | Docker build in every phase verification chain + integrated | covered |
| NFR-1 | P2.T2 | coherent exact-pinned TanStack snapshot, no skipped sibling | covered |
| NFR-2 | P2.T1 | Node 24 CI/Docker ≥22.12 gate inventoried | covered |
| NFR-3 | P2.T2 | behavior-preserving adaptations only; F-1 fixes the one edge regression | covered* |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- <none>

### Low

- **F-1 — ErrorFallback empty-message edge + unjustified `as` cast**
  - **File:** `src/components/ui/error-fallback.tsx:13-20`
  - **What:** (a) An `Error` with empty `message` now renders blank; pre-diff code fell back to `"An unexpected error occurred."`. (b) Digest extraction casts `(error as { digest?: unknown } …)` with no justification comment, against `project.md` ("no `as` casts without a comment"; narrow with a type guard).
  - **Why:** Minor UX regression on the edge the `unknown` widening exists to handle; style-guide violation introduced by this diff.
  - **Fix:** `error.message || "An unexpected error occurred."` for `Error` instances; replace cast with `"digest" in error` narrowing + `typeof === "string"` check.
  - **Requirement:** FR-3, NFR-3
  - **Test gap:** none existing for this component rendering branches; fix verified by type-check/lint/test suite.

- **F-2 — Stale pre-upgrade prose in tech-stack Constraints/Policy/Open Questions**
  - **File:** `conductor/tech-stack.md:295` (also 311–313, 328–334, 344–357)
  - **What:** Constraints still say convex CLI "is pinned to `1.31.2`" and `pnpm-workspace.yaml` exists "solely" for `allowBuilds`; Upgrade Policy says "no Renovate/Dependabot configuration" and TanStack cannot advance until Vite 8 lands; Open Questions 1/4/5 pose landed decisions as open. The modernization table (lines 166–168) is accurate.
  - **Why:** Contradicts `package.json` (convex 1.51.2, vite ^8.4.2) and `.github/dependabot.yml`; a maintainer reading Constraints could wrongly revert the client pin.
  - **Fix:** Update Constraints (client 1.51.2; backend bump pending per Phase 3 runbook; deploy functions only after backend bump), drop "solely", record Dependabot as landed in policy, move Open Questions 1/4/5 to Resolved.
  - **Requirement:** FR-5
  - **Test gap:** none (docs).

## Overrides

- <none>

## Plan compliance

All 9 tasks (P1.T1–P3.T3) checked `[x]` and actually implemented; each phase verified with checkpoint + evidence. Non-conductor diff confined to `.github/dependabot.yml`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, and the three `src/` files — within the union of phase Touches (`src/`). Documented deviations only: `pnpm-workspace.yaml` `minimumReleaseAgeExclude` (Phase 3) and `@auth/core` peer alignment (Phase 3). No `vite.config.ts`/`docker`/`workflows`/`convex/` changes. No unjustified pin-style breakage.

## Out of scope

- Live Coolify `convex-backend` bump, production `convex deploy`, live auth/websocket smoke — owner runbook by design (FR-4 manual exception).
- `@convex-dev/auth` 2.x migration, nitro rc adoption, `@vitejs/plugin-react` 6.x, 11 remaining outdated majors — future individual Dependabot PRs.

## Debt

- <none carried; F-1/F-2 fixed in round 1>

## Doc sync

`updated` — F-2 corrections applied in fix round 1 (Constraints, workspace bullet, Upgrade Policy, Open Questions 1/4/5 → Resolved), on top of the pre-review doc-sync commit `15782cf`. Evidence: `verification/phase-R1.md`.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS WITH FINDINGS | 0 | 0 | 0 | 2 | 2 (F-1, F-2 via trivial-fix fast path; verification/phase-R1.md) |

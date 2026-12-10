# Burn down open tech-debt issues and reconcile stale docs — Implementation Plan

> **Branch:** `chore/20261210-burn-down-tech-debt-issues`
> **Base:** `main` @ `3c9fd4ec4d0bbbff9a62cf2b167f94ce92e83e42`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Quick wins, docs, and hygiene

- **Goal:** #13/#15 fixed, #14 docs reconciled, stale merged-track branches
  deleted (backup branch untouched).
- **Depends on:** none
- **Covers:** FR-2, FR-5, FR-6, FR-7, AC-2, AC-5, AC-6, AC-7
- **Touches:** `src/styles/variables.css`, `src/components/layout/Header.tsx`,
  `src/components/layout/MobileNav.tsx`,
  `src/components/layout/__tests__/mobile-nav.test.tsx`,
  `conductor/tech-stack.md`, `conductor/workflow.md`, `conductor/index.md`,
  `docs/PROGRESS.md`,
  `conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Fade-in utility (#13)** — covers: FR-5 — define `.animate-fade-in` in `src/styles/variables.css` using the existing `@keyframes fade-in` (check the reduced-motion block first and keep its `animation: none` for the utility); confirm the home route (`src/routes/index.tsx`) needs no change
- [x] **P1.T2: Desktop header parity (#15)** — covers: FR-6 — wire the desktop header row to the shared `isActiveDestination` helper (aria-current + active styling parity with the mobile panel) and extend the layout tests to assert the desktop row's active destination
- [x] **P1.T3: Documentation reconciliation (#14)** — covers: FR-2 — update `conductor/tech-stack.md` coverage row to the `vite.config.ts`-enforced floor naming it the source of truth; sync `conductor/workflow.md` coverage thresholds to the enforced floor; replace/drop the `docs/PROGRESS.md` Phase-9 header; correct `conductor/index.md` agent-template version notes to v2.3
- [x] **P1.T4: Branch hygiene** — covers: FR-7 — delete `feat/20261027-agent-content-api`, `fix/20261027-public-mobile-navigation`, and `t3/ansyar-dev-domain-migration` locally and remotely where present (skip any checked out in a live worktree and report it instead); verify `backup/local-main-before-reconcile` remains; record the inventory in phase evidence

**Result:** verified
**Checkpoint:** 3a478f2
**Evidence:** conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-1.md

## Phase 2: Contrast R1–R7 to AA

- **Goal:** Every R1–R7 pair meets WCAG AA in both themes (or is removed),
  with a measured-ratio evidence table and the guidelines gap row closed.
- **Depends on:** Phase 1
- **Covers:** FR-3, AC-3
- **Touches:** `src/styles/variables.css`, `src/**/*.css`,
  `conductor/product-guidelines.md`,
  `conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P2.T1: Token and component fixes** — covers: FR-3 — read the R1–R7 audit in `conductor/archive/20261026-accessibility-wcag-aa/verification/phase-5.md` (P5.T4), then adjust design tokens/component styles per pair (light-theme accent overrides for R2/R3; owner-approved brand adjustments for R1/R4/R5; placeholder opacity R6; badge-success R7), keeping both themes AA for each pair's text size class
- [x] **P2.T2: Ratio evidence and guidelines** — covers: FR-3 — record a measured-ratio table (hand-computed WCAG luminance, cross-checked) for R1–R7 in both themes in phase evidence, update any affected a11y tests, and close or re-scope the known-gaps row in `conductor/product-guidelines.md` to match the measured result

**Result:** verified
**Checkpoint:** 3b337af
**Evidence:** conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-2.md

## Phase 3: Prev/next pagination and closeout

- **Goal:** Blog listing no longer computes exact totals; RM-2 row dropped;
  final verification green with build.
- **Depends on:** Phase 2
- **Covers:** FR-1, FR-4, FR-8, AC-1, AC-4, AC-8
- **Touches:** `convex/blog.ts`, `convex/__tests__/`, `src/components/ui/pagination.tsx`,
  `src/components/ui/__tests__/`, `src/components/features/blog/BlogContent.tsx`,
  `src/components/features/blog/__tests__/blog-content.test.tsx`,
  `conductor/roadmap.md`,
  `conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-3.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P3.T1: Bounded hasNext query** — covers: FR-4 — rewrite `listPublished` in `convex/blog.ts` to walk published posts in order, skipping the offset and collecting `pageSize + 1` matches (early stop), returning the slice plus `hasNext` with `total`/`totalPages` removed; grep for every consumer of the old shape and update them; update/add query tests for boundary cases (exact-multiple final page, partial page, beyond-end page, category/tag filters)
- [x] **P3.T2: Prev/next pagination UI** — covers: FR-4 — rework `Pagination` to prev / current-page indicator / next with correct disabled states and preserved search params; rewire `BlogContent` to `hasNext`; update component tests (blog-content mocks, pagination disabled states)
- [x] **P3.T3: RM-2 drop and final verification** — covers: FR-1, FR-8 — move the RM-2 roadmap row to `Dropped` with reason “completed via 20261210-burn-down-tech-debt-issues” (separate `chore(conductor): drop roadmap item RM-2` commit before the completion commit); run the full Phase 3 Verification including build and record results + the tower stale-run cleanup note (6 files, doctor-to-zero check at the tower gate) in phase evidence

**Result:** verified (primary reran exact chain + build, exit 0; deviations accepted: blog-index-prefetch mock-shape update forced by new shape, no production route change; RM-2 drop squashed into phase commit per track squash config, diff carried in it; tower stale-run cleanup remains a tower-gate note)
**Checkpoint:** a074ee6
**Evidence:** conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-3.md

## Phase R1: Review Fixes

- **Goal:** Resolve review round-1 findings F1–F5 (pagination CSS/link/touch
  targets; fixed-dark token pins in header and contact icons).
- **Depends on:** Phase 3
- **Covers:** F1, F2, F3, F4, F5 (FR-3, FR-4, AC-3, AC-4)
- **Touches:** `src/components/ui/pagination.tsx`,
  `src/components/ui/__tests__/pagination.test.tsx`,
  `src/components/features/blog/BlogContent.tsx`,
  `src/components/features/blog/__tests__/blog-content.test.tsx`,
  `src/components/Header.tsx`,
  `src/components/layout/__tests__/mobile-nav.test.tsx`,
  `src/routes/contact.tsx`,
  `conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-R1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
  plus built-CSS grep for the filled-orange utility and recomputed pin ratios
  recorded in evidence
- **Status:** verified

- [x] **R1.T1: Pagination classes, links, targets (F1, F3, F5)** — covers: F1, F3, F5 — replace bare theme utilities with arbitrary-var syntax (`bg-(--color-ubuntu-orange-filled)` etc.); render Prev/Next as links with hrefs preserving category/tag (disabled non-navigable via `aria-disabled`); `h-10` → `h-11`; update tests to assert hrefs and class strings
- [x] **R1.T2: Fixed-dark token pins (F2, F4)** — covers: F2, F4 — pin Header active pill + logo icon to `text-(--color-ubuntu-orange-dark)`; pin contact Mail/MapPin icons to dark tokens; record recomputed ratios in evidence
- [x] **R1.T3: Verification evidence** — covers: F1–F5 — full chain incl. build; built-CSS grep proving the filled utility rule exists; per-finding resolution record in `verification/phase-R1.md`

**Result:** verified (primary reran exact chain incl. build, exit 0; built-CSS grep proves filled/pin utilities emitted; deviations accepted: extra lint-fix commit instead of amend, inert-Link disabled treatment per reviewer register + Biome a11y)
**Checkpoint:** 6304b8f
**Evidence:** conductor/tracks/20261210-burn-down-tech-debt-issues/verification/phase-R1.md

# Burn down open tech-debt issues and reconcile stale docs — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

One chore bundle that clears the project's recorded debt board: GitHub issues
#3 (sub-AA contrast R1–R7), #6 (blog listing full-scan pagination), #13
(inert `animate-fade-in`), #14 (documentation drift), and #15 (desktop header
active parity), plus the RM-2 remainder (stale conductor run files behind the
6 doctor warnings) and stale merged-track branches. Promoted from roadmap
RM-5, absorbing RM-2.

## Problem / Motivation

Board hygiene has decayed below the level the workflow assumes: doctor
reports 6 warnings, the `Now` roadmap bucket holds a stale RM-2 row whose
title describes work already done, four doc surfaces state facts that no
longer hold (coverage floors, agent template version, PROGRESS phase), and
five issues sit open. Every subsequent track verifies against this baseline,
so drift compounds silently.

## Goals & Success Metrics

- **Goal:** Doctor warnings at zero, all five issues addressed or closed by
  the PR, docs stating current enforced facts, stale branches gone.
- **Metric:** `conductor-status --doctor` warnings = 0 at the tower
  completion gate; evidence ratio table for R1–R7; pagination query provably
  bounded (no total computed); greps confirm reconciled docs.

## Scope

### In Scope

- RM-2 remainder: removal of the 6 stale `.conductor/runs/*.json` files
  (tower-root runtime state, executed at the tower completion gate) and the
  RM-2 roadmap row dropped with reason “completed via this track”.
- #14 docs: `conductor/tech-stack.md` coverage row, `conductor/workflow.md`
  coverage thresholds, `docs/PROGRESS.md` header, `conductor/index.md`
  agent-template version notes.
- #3 contrast: token/component adjustments so R1–R7 meet WCAG AA in all
  theme states, with measured-ratio evidence and the known-gaps row in
  `conductor/product-guidelines.md` closed.
- #6 pagination: `listPublished` returns the page slice plus `hasNext` via
  a bounded walk; `total`/`totalPages` removed; `Pagination` becomes
  prev/current/next; `BlogContent` rewired.
- #13: define the `.animate-fade-in` utility in `variables.css`.
- #15: desktop header row consumes the shared `isActiveDestination` helper
  with `aria-current` and mobile-parity active styling.
- Branch hygiene: delete stale merged-track branches local + remote
  (`feat/20261027-agent-content-api`,
  `fix/20261027-public-mobile-navigation`,
  `t3/ansyar-dev-domain-migration`); `backup/*` untouched.

### Out of Scope

- Blog full-text search (RM-6), freshness signals (RM-4), upgrades (RM-7),
  Cmd+K (RM-8).
- Deleting the `backup/local-main-before-reconcile` safety branch.
- Editing archived track artifacts of other tracks.
- Content changes in the CMS (the one malformed blog link is owner CMS work
  already tracked outside this repo).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Stale-run cleanup: the 6 `.conductor/runs/*.json` files pointing at deleted branches are removed at the tower completion gate (gitignored tower-root state); doctor warnings reach 0. The RM-2 roadmap row is dropped with reason “completed via this track” (allowlist refresh landed in `ff10ac9`; stale-run cleanup lands here) | must |
| FR-2 | Docs reconciled (#14): `tech-stack.md` coverage row states the floor enforced by `vite.config.ts` and names it the source of truth; `workflow.md` coverage thresholds match the enforced floor; `PROGRESS.md` header no longer claims Phase 9 is current (replaced with current state or dropped for the changelog); `index.md` agent-template notes say v2.3 | must |
| FR-3 | Contrast (#3): every R1–R7 pair either meets WCAG AA in all theme states after token/component adjustments — brand-colour changes for R1/R4/R5 are approved by the fix-all decision — with a measured-ratio evidence table, and the `product-guidelines.md` known-gaps row closed or re-scoped to match | must |
| FR-4 | Pagination (#6): `listPublished` returns the requested page slice plus `hasNext`, computed by a bounded walk that stops at `pageSize + 1` matching documents (after the offset); `total`/`totalPages` are removed from the return shape and all consumers updated; `Pagination` renders prev / current-page indicator / next with correct disabled states and preserved search params; `?page=N` URLs keep working and a beyond-end page shows the existing empty state with prev available | must |
| FR-5 | Fade-in (#13): `.animate-fade-in` utility is defined in `src/styles/variables.css` using the existing `@keyframes fade-in`, with the existing reduced-motion `animation: none` rule preserved; the home route needs no change | must |
| FR-6 | Header parity (#15): the desktop header row uses the shared `isActiveDestination` helper from `MobileNav.tsx`, rendering `aria-current="page"` and the same active styling as the mobile panel | must |
| FR-7 | Branch hygiene: the three listed merged-track branches are deleted locally and remotely (where present); `backup/local-main-before-reconcile` remains intact | must |
| FR-8 | Verification and closure: per-phase workflow gate (build at final phase); the PR body references #3/#6/#13/#14/#15 for auto-close on merge; the tower verifies doctor warnings = 0 at completion | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Surgical diffs only; no new dependencies; no unrelated refactors |
| NFR-2 | Contrast fixes are measured, not eyeballed: ratios hand-computed with the WCAG relative-luminance formula and cross-checked, following the Phase-5 audit method |
| NFR-3 | Pagination change is API-breaking internally by design (`total`/`totalPages` removal); every consumer is updated in the same phase so type-check catches stragglers |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Doctor warnings = 0 at the tower gate; RM-2 row sits in `Dropped` with the completed-via reason | FR-1 |
| AC-2 | Greps confirm: tech-stack coverage row matches `vite.config.ts` and names it source of truth; workflow thresholds match the enforced floor; PROGRESS header makes no Phase-9-current claim; index.md notes say v2.3 | FR-2 |
| AC-3 | Evidence table lists measured ratios for R1–R7 in both themes, each meeting AA for its text size class (or the pair removed); `product-guidelines.md` known-gaps row closed/re-scoped accordingly | FR-3 |
| AC-4 | Query tests: `hasNext` is correct at boundaries (exact-multiple final page → false; partial page → true/false correctly), return shape has no `total`/`totalPages`, and the walk stops after the slice + 1; pagination tests cover prev/next disabled states and preserved search params | FR-4 |
| AC-5 | `.animate-fade-in` is defined with the existing keyframes and the reduced-motion override intact; the home container renders with the class (no inert class remains) | FR-5 |
| AC-6 | Desktop header test: the active destination link carries `aria-current="page"` and active styling in the desktop row | FR-6 |
| AC-7 | The three listed branches are absent locally and remotely; `backup/local-main-before-reconcile` still exists | FR-7 |
| AC-8 | Full verification passes (`pnpm test` incl. new/updated tests; `pnpm build` at final phase) | FR-8 |

## Edge Cases

- Blog listing filters (category/tag) under the bounded walk: scanning
  stops as soon as offset + pageSize + 1 matches are collected, never
  reading the remainder of the published set.
- Exact-multiple page counts: a final page with exactly `pageSize` posts
  reports `hasNext: false` (the +1 probe finds nothing more).
- Deep `?page=` beyond the end: empty state renders, prev link still works.
- Contrast adjustments must hold in both themes and under the
  reduced-motion media query (unchanged).
- Branch deletion raced against checked-out worktrees: branches checked
  out in a live worktree are removed only after that worktree is gone;
  the `backup/*` branch is never a deletion candidate.

## Dependencies

- **Tracks:** none. RM-2 is absorbed (no track id); its allowlist work
  landed in `ff10ac9`.
- **External:** none. Stale-run deletion is tower-root local state at the
  completion gate.

## Open Questions & Assumptions

- **Assumption (owner decision):** fixing all R1–R7 pairs — including
  brand-colour adjustments for R1/R4/R5 — is approved; no pair is left as
  an accepted exemption unless the evidence table proves AA unreachable,
  in which case it is recorded with rationale instead of silently kept.
- **Assumption:** `backup/local-main-before-reconcile` is a deliberate
  safety branch and stays.
- **Assumption:** the stale `.conductor/runs/*.json` files are disposable
  runtime state of merged tracks; deletion needs no backup.
- **Assumption:** numbered blog pagination is acceptable to lose (explicit
  owner choice); `?page=N` deep links continue to resolve.

## References

- Roadmap RM-5 and RM-2 (`conductor/roadmap.md`)
- GitHub issues #3, #6, #13, #14, #15
- `conductor/archive/20261026-accessibility-wcag-aa/verification/phase-5.md`
  (R1–R7 audit, section P5.T4)
- `conductor/workflow.md` — Verification Strategy

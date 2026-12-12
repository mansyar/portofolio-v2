# Review: Add pixel companion cameos (404 and footer)

- **Track:** `20261212-add-pixel-companion-cameos`
- **Type:** `feature`
- **Branch:** `feat/20261212-add-pixel-companion-cameos`
- **Range:** `ff2bd5283b6799a2256d17ffd9291d962be40edb..46537dd`
- **Date:** `2026-12-12`
- **Verdict:** `PASS`

## Summary

All FR/NFR/AC requirements are implemented and verified. Round 1 returned PASS WITH FINDINGS with one Medium finding (F1: the lost bubble inherited the hero's right-anchored `nowrap` geometry and clipped long lines at narrow viewports). Phase R1 fixed it with a CSS-only lost-bubble override (`46537dd`); targeted re-review confirmed F1 resolved, hero/footer rules byte-identical, and no new findings. Final verdict: PASS.

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `verification/integrated.md`; primary re-run on `46537dd` exit 0 |
| lint | `pnpm lint` | pass (21 pre-existing warnings in untouched files) | `verification/integrated.md`; primary re-run on `46537dd` |
| format | `pnpm format:check` | pass | `verification/integrated.md` |
| test | `pnpm test` | pass (65 files / 349 tests) | `verification/phase-1.md`, `verification/integrated.md`; primary re-run on `46537dd` |
| build | `pnpm build` | pass | `verification/integrated.md`; primary re-run on `46537dd` |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1 | `PixelCompanion.test.tsx:66-294` (hero tests unmodified) | covered |
| FR-2 | P1.T1 | `PixelCompanion.test.tsx:296-397`, `PixelCompanion.tsx:32-39`, `PixelCompanion.css:314-327` (F1 fix) | covered |
| FR-3 | P1.T1 | `PixelCompanion.test.tsx:399-423`, `footer.test.tsx:16-48` | covered |
| FR-4 | P1.T2 | `NotFound.tsx:9-14`, `Footer.tsx:31-34`, `not-found.test.tsx:21-32` | covered |
| FR-5 | P1.T1 | `PixelCompanion.css:293-328,366-389` (CSS inspection; jsdom cannot evaluate media queries) | covered |
| FR-6 | P1.T3 | three listed test files | covered |
| NFR-1 | P1.T1 | diff file list (no deps/assets/`package.json`) | covered |
| NFR-2 | P1.T1 | hero class/`data-state` contract pinned by unmodified tests | covered |
| NFR-3 | P1.T1 | diff (no fetch/storage/analytics added) | covered |
| AC-1..AC-6 | P1.T1–P1.T3 | `verification/phase-1.md`, `verification/integrated.md` | covered |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- **F1 — Lost bubble inherits hero right-anchored nowrap geometry and clips long lines**
  - **File:** `src/components/features/home/PixelCompanion.css:249-269`
  - **What:** The lost variant reused the hero bubble (`right: 0; white-space: nowrap`) with no lost override, while the lost robot is centered in the 404 card — longest lines ('have you tried turning the page off and on?') clipped off the left edge at 360px and overflowed the card on desktop.
  - **Why:** AC-2's contextual lines not fully readable for sighted users at the 360px breakpoint.
  - **Fix:** Add lost-specific bubble rule: center on robot (`left: 50%`, `translateX(-50%)`), wrap within `max-width: min(20rem, calc(100vw - 2rem))`, recenter tail. Done in `46537dd` (CSS additions only); targeted re-review: RESOLVED.
  - **Requirement:** FR-2
  - **Test gap:** jsdom cannot layout; fix verified by CSS inspection + reviewer geometry check. No e2e harness exists in this repo for a 360px bounding-box assertion.

### Low

- <none>

## Overrides

- <none>

## Plan compliance

Every planned task (P1.T1–P1.T3) is accounted for with verification evidence; no task marked complete without verification. Actual non-conductor touches exactly match Phase 1 `Touches`; no deviations. Minor plan-prose note (no code impact): the Phase 1 header `Covers` line omits FR-6/AC-6 although P1.T3 covers FR-6 and AC-6 is verified.

## Out of scope

- <none>

## Debt

- <none>

## Doc sync

`none` — spec names no doc updates; `product.md`/`tech-stack.md`/`product-guidelines.md` have no PixelCompanion mention; no new dependencies or commands.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS WITH FINDINGS → PASS (after R1 + re-review) | 0 | 0 | 1 | 0 | 1 |

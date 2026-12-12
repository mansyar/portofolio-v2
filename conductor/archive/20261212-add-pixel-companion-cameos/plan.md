# Add pixel companion cameos (404 and footer) — Implementation Plan

> **Branch:** `feat/20261212-add-pixel-companion-cameos`
> **Base:** `main` @ `ff2bd5283b6799a2256d17ffd9291d962be40edb`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Cameo variants and placements

- **Goal:** `PixelCompanion` supports stationary lost/footer cameo
  variants (hero default unchanged), placed on the 404 page and in the
  footer, proven by tests.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, FR-4, FR-5, AC-1, AC-2, AC-3, AC-4, AC-5
- **Touches:** `src/components/features/home/PixelCompanion.tsx`,
  `src/components/features/home/PixelCompanion.css`,
  `src/components/NotFound.tsx`, `src/components/layout/Footer.tsx`,
  `src/components/features/home/__tests__/PixelCompanion.test.tsx`,
  `src/components/__tests__/not-found.test.tsx`,
  `src/components/layout/__tests__/footer.test.tsx`,
  `conductor/tracks/20261212-add-pixel-companion-cameos/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P1.T1: Variantprop and stationary CSS** — covers: FR-1, FR-2, FR-3, FR-5 — add `variant` (`"hero"` default | `"lost"` | `"footer"`) to `PixelCompanion` with hero output/behavior unchanged; lost variant renders the button (`aria-label="Say hello to the lost terminal robot"`) with the RM-13 precedence engine over the lost generic pool verbatim (greeting/escalation strings unchanged); footer variant renders only the `aria-hidden` decorative sprite (no button/bubble/timers); add stationary CSS modifier(s) restricting cameos to idle frames with no walk translation and reduced-motion coverage, hero keyframes untouched
- [x] **P1.T2: Surface placements** — covers: FR-4 — render the lost variant in `NotFound` centered in the card in place of the `AlertTriangle` medallion above the heading; render the footer variant in `Footer` inside the footer content adjacent to the status line
- [x] **P1.T3: Variant and placement tests, final verification** — covers: FR-6 — extend `PixelCompanion.test.tsx` (hero cases unmodified; lost greeting by mocked hour, lost-pool verbatim cycling, escalation tiers; footer has no button/bubble and is `aria-hidden`), `not-found.test.tsx` (cameo + accessible label), footer test (decorative mini present); run the full Phase 1 Verification including build and record results in phase evidence

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 1
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** — covers: <finding ID>
-->

# Add seasonal palette variants for pixel companion — Implementation Plan

> **Branch:** `feat/20261212-add-seasonal-palette-variants`
> **Base:** `main` @ `c535ebc90c8aaedcf89b5b0f934c149518473169`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Seasonal sheets, resolver, and wiring

- **Goal:** The companion renders winter/Ramadan/Eid palettes inside
  their date windows (explicit `palette` prop overrides), across all
  variants, with the base sheet and timelines untouched.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, FR-4, FR-5, AC-1, AC-2, AC-3, AC-4, AC-5
- **Touches:** `public/companion-sheet-winter.png`,
  `public/companion-sheet-ramadan.png`, `public/companion-sheet-eid.png`,
  `src/components/features/home/PixelCompanion.tsx`,
  `src/components/features/home/PixelCompanion.css`,
  `src/components/features/home/__tests__/PixelCompanion.test.tsx`,
  `conductor/tracks/20261212-add-seasonal-palette-variants/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified
- **Result:** verified
- **Checkpoint:** ee6c16e
- **Evidence:** conductor/tracks/20261212-add-seasonal-palette-variants/verification/phase-1.md

- [x] **P1.T1: Seasonal sheets and CSS selectors** — covers: FR-3, FR-4 — author the winter, Ramadan, and Eid sheets with px at identical dimensions/6-frame layout to the base sheet (palette swaps + small in-grid accents; base sheet unchanged), commit under `public/`, and add `[data-palette="winter|ramadan|eid"]` sprite `background-image` selectors in `PixelCompanion.css` without touching any keyframes or motion rules; record each sheet's dimensions against base in phase evidence
- [x] **P1.T2: Resolver and palette prop** — covers: FR-1, FR-2, FR-5 — add the `PixelCompanionPalette` type, `seasonForDate` pure resolver with named window constants (winter Dec 1–Jan 15; ramadan Feb 18–Mar 19 2027; eid Mar 20–Mar 24 2027; else base), and the `palette` prop (explicit wins, omitted → resolver) threaded through hero/lost/footer roots as `data-palette`; speech, aria, timers, and variant dispatch unchanged
- [x] **P1.T3: Resolver and wiring tests, final verification** — covers: FR-6 — extend `PixelCompanion.test.tsx` with mocked-date resolver boundaries (both edges of every window + mid-year base), override-beats-date, and `data-palette` rendering for hero/lost/footer (existing RM-13/RM-14 cases unmodified); run the full Phase 1 Verification including build and record results in phase evidence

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

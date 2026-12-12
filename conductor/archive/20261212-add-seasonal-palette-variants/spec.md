# Add seasonal palette variants for pixel companion — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Give the pixel companion seasonal palette variants — winter, Ramadan, and
Eid sheets authored with px — selected automatically by local date windows
with an explicit prop override. Palettes are visual only: speech lines,
variant behavior, and animation timelines are unchanged. Promoted from
roadmap RM-15 (feature, low), building on RM-11 (companion sprite), RM-13
(contextual speech), and RM-14 (cameo variants).

## Problem / Motivation

The companion wears its base palette all year. Seasonal variants are the
cheapest remaining personality surface: one sprite sheet swap per season,
authored with the same px pipeline as the base sheet. RM-14's merged
variant API (`hero | lost | footer`) is the foundation — every variant
shares the one sprite element, so a palette selector applied at the
component root dresses all appearances at once. The winter window is
immediately relevant, and Ramadan/Eid follow in the 2027 calendar.

## Goals & Success Metrics

- **Goal:** On any date inside a seasonal window the companion renders in
  that season's palette across hero, 404, and footer appearances; outside
  windows it renders in base; an explicit `palette` prop always wins.
- **Metric:** Resolver boundary tests at mocked dates pin every window
  edge; component tests pin `data-palette` per variant; all three sheets
  verified at identical dimensions to base.

## Scope

### In Scope

- Pure `seasonForDate` resolver over local-date windows (named constants).
- `palette` prop on `PixelCompanion` (explicit → resolver → base).
- Three px-authored seasonal sheets under `public/`, same dimensions and
  6-frame layout as `public/companion-sheet.png`.
- CSS `[data-palette="…"]` sprite `background-image` selectors.
- Resolver + component tests; phase evidence records sheet dimensions.

### Out of Scope

- Seasonal speech lines (palettes are visual only in this track).
- CSS-filter recolors of the base sheet (sheets are px-authored).
- CMS/settings-driven palette control; admin UI for seasons.
- New frames, poses, accessories beyond small in-grid seasonal accents,
  or any change to animation timelines.
- Hijri-calendar computation (windows are fixed local-date constants,
  tunable yearly — see Assumptions).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Date resolver: a pure `seasonForDate(date)` using local date parts returns `winter` for Dec 1–Jan 15 (inclusive, cross-year), `ramadan` for Feb 18–Mar 19 2027, `eid` for Mar 20–Mar 24 2027, and `base` otherwise. Windows are named constants at the top of the component module | must |
| FR-2 | Palette selection: `PixelCompanion` accepts `palette?: "base" \| "winter" \| "ramadan" \| "eid"`. An explicit prop wins; when omitted, the resolver decides from the current local date. The prop applies identically to all variants (hero, lost, footer) | must |
| FR-3 | Seasonal sheets: `public/companion-sheet-winter.png`, `public/companion-sheet-ramadan.png`, and `public/companion-sheet-eid.png`, each authored with px at the **identical pixel dimensions and 6-frame layout** as the base sheet (palette swaps plus small seasonal accents inside the existing frame grid). The base sheet file is unchanged | must |
| FR-4 | CSS wiring: sprite `background-image` swaps via `[data-palette="winter"]`, `[data-palette="ramadan"]`, and `[data-palette="eid"]` selectors on the companion root. Hero walk timeline, idle timeline, hop, stationary modifiers, and reduced-motion rules are untouched | must |
| FR-5 | Component wiring: every variant's root element carries `data-palette` set to the resolved palette (the decorative footer span included). Speech pools, aria labels, timers, and variant dispatch are unchanged | must |
| FR-6 | Tests: resolver boundaries at mocked local dates — Dec 25 → winter, Jan 15 → winter, Jan 16 → base, Dec 1 → winter, Nov 30 → base, Feb 17 2027 → base, Feb 18 2027 → ramadan, Mar 19 2027 → ramadan, Mar 20 2027 → eid, Mar 24 2027 → eid, Mar 25 2027 → base, a mid-year date → base; explicit `palette` prop overrides the resolver at a fixed mocked date; `data-palette` renders correctly for hero, lost, and footer variants. Existing RM-13/RM-14 tests pass unmodified | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No new dependencies; seasonal sheets are static assets served like the base sheet |
| NFR-2 | Resolver is pure and date-injected (defaults to `new Date()` at render); tests mock system time as in RM-13 |
| NFR-3 | No persisted preference, network request, or analytics added by palette selection |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Mocked Dec 25 → resolved palette `winter` and the winter sheet selector applies; mocked Jun 15 → `base` | FR-1, FR-4, FR-5 |
| AC-2 | Mocked Feb 18 2027 → `ramadan`, Mar 19 2027 → `ramadan`, Mar 20 2027 → `eid`, Mar 24 2027 → `eid`, Mar 25 2027 → `base` | FR-1 |
| AC-3 | Explicit `palette="eid"` at a mocked June date renders the `eid` palette (override beats resolver) | FR-2 |
| AC-4 | Lost and footer variants render their roots with the resolved `data-palette`; footer remains non-interactive and decorative | FR-5 |
| AC-5 | All three seasonal sheets exist at identical dimensions to the base sheet; the base sheet file is byte-unchanged | FR-3 |
| AC-6 | Full verification green including build; RM-13/RM-14 companion tests pass unmodified | FR-6 |

## Edge Cases

- Winter window crosses the year boundary (Dec 1–Jan 15): Dec 31 and Jan 1–15 both resolve `winter`; Jan 16 resolves `base`.
- `palette="base"` explicitly forces base even inside a seasonal window.
- SSR/first paint: the resolver runs during render from the viewer's clock (client-only companion, consistent with RM-13); no hydration mismatch concerns beyond today's client-rendered sprite, and no flash of wrong sheet beyond the base-first paint the component already has.
- A missing/failed seasonal sheet degrades to a transparent sprite (same failure mode as today's base sheet); no JS fallback is added in this track.

## Dependencies

- **Tracks:** `20261211-add-pixel-companion-hero` (RM-11),
  `20261212-add-contextual-speech-lines` (RM-13), and
  `20261212-add-pixel-companion-cameos` (RM-14) — complete and merged
  (RM-14 merged as PR #35, commit `c535ebc`, ancestor of this track's
  base); satisfied.
- **External:** px sprite pipeline (same authoring path as the base
  sheet) for generating the three seasonal sheets.

## Open Questions & Assumptions

- **Assumption (owner-approved design):** fixed local-date windows instead
  of Hijri computation. Ramadan 1447 AH is expected ~Feb 18–Mar 19 2027
  and Eid al-Fitr ~Mar 20 2027 (sighting-dependent); the constants are
  named and yearly-tunable, and exact dates should be re-verified against
  the calendar as the window approaches.
- **Assumption:** seasonal accents stay inside the existing frame grid and
  silhouette (recolors plus small details like a winter tint/scarf tones,
  Ramadan green-gold, Eid brighter celebratory accents) — no new poses.
- **Assumption:** visual-only scope (no seasonal speech lines) keeps this
  track small; lines can follow in a later track if wanted.

## References

- Roadmap RM-15 (`conductor/roadmap.md`)
- `src/components/features/home/PixelCompanion.tsx` (variant dispatch, RM-14)
- `src/components/features/home/PixelCompanion.css` (sprite sheet + timelines)
- `public/companion-sheet.png` (base sheet — layout/dimension reference)

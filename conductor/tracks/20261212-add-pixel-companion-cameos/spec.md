# Add pixel companion cameos (404 and footer) — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Extend the pixel companion beyond the hero with two cameo variants: a
stationary "lost robot" on the 404 page that speaks contextually on
activation, and a silent decorative mini in the footer on every page.
Implemented as a `variant` prop on the existing `PixelCompanion` component
(hero remains the default, unchanged). Promoted from roadmap RM-14
(feature, low), building on RM-11 (companion hero) and RM-13 (contextual
speech, merged).

## Problem / Motivation

The companion currently exists only in the hero. Two surfaces beg for it:
the 404 page, where a lost robot is the natural apology, and the footer,
where a stationary mini can sign off on every page. RM-13's contextual
speech engine just merged, so a speaking lost variant costs little extra —
and placing cameos now settles the variant API before RM-15 (seasonal
palettes) and RM-16 (Q&A panel) build on it.

## Goals & Success Metrics

- **Goal:** The 404 page gets a stationary lost robot with click-to-speak
  contextual lines; every page's footer gets a silent decorative mini;
  the hero companion is behaviorally untouched.
- **Metric:** Tests pin all three variants (hero regression unmodified,
  lost pool/escalation, footer non-interactive) plus both placements.

## Scope

### In Scope

- `variant: "hero" | "lost" | "footer"` prop on `PixelCompanion`
  (default `"hero"`).
- Lost variant: stationary sprite (idle/blink frames only), button with
  its own aria-label, RM-13 contextual precedence with a lost-page
  generic line pool.
- Footer variant: non-interactive decorative sprite, `aria-hidden`.
- Stationary CSS modifier(s) in `PixelCompanion.css` with reduced-motion
  coverage.
- Placements in `NotFound` (in place of the alert medallion) and
  `Footer` (adjacent to the status line).
- Variant/placement tests, hero tests unmodified.

### Out of Scope

- RM-15 seasonal palette variants and RM-16 Q&A panel.
- Walking/moving cameos; hover-triggered speech.
- Sprite sheet or asset changes (cameos reuse the existing sheet frames).
- CMS-editable cameo lines (strings locked in this spec).
- Hero redesign or any change to hero behavior/markup/classes.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Variant prop: `PixelCompanion` accepts `variant` (`"hero"` default, `"lost"`, `"footer"`). With no props the rendered output and behavior are exactly as today — walk timeline, contextual speech precedence (escalation > arrival greeting > generic), hop-once-per-show, bubble/`aria-live`, `aria-label` — and existing hero tests pass unmodified | must |
| FR-2 | Lost variant: stationary (idle/blink frames only, no horizontal walk translation); renders a real `<button type="button">` with `aria-label="Say hello to the lost terminal robot"`; activation reuses the RM-13 contextual engine with unchanged greeting (`morning/afternoon/evening, human.`) and escalation (`boop.` / `boop boop.` / `okay, that's enough boops.`) strings, but its generic pool is the lost-page cycle verbatim, in order: `404: robot not found.`, `$ cd ../`, `this page never existed.`, `have you tried turning the page off and on?`, `$ ls /home`, `signal lost. try the button below.` — then wraps | must |
| FR-3 | Footer variant: non-interactive decorative sprite only — no `<button>`, no speech bubble, no timers or speech state; the rendered element is `aria-hidden="true"` so assistive technology skips it; stationary idle/blink frames only | must |
| FR-4 | Placements: `NotFound` renders the lost variant centered inside the card in place of the `AlertTriangle` medallion, above the 404 heading; `Footer` renders the footer variant inside the footer content adjacent to the status line | must |
| FR-5 | CSS: stationary modifier class(es) in `PixelCompanion.css` restrict cameo animation to the idle frames with no walk translation; hero keyframes/timeline/selectors untouched; reduced-motion rules cover the cameo classes the same way they cover hero motion today | must |
| FR-6 | Tests: variant tests in `PixelCompanion.test.tsx` (hero regression; lost greeting by mocked hour, lost-pool cycling verbatim, escalation tiers; footer renders no button/bubble and is `aria-hidden`), a `NotFound` test asserting the cameo and its accessible label, and a footer test asserting the decorative mini is present. Hero test cases are not modified | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No sprite/asset change; no new dependencies |
| NFR-2 | Default-variant DOM, class names, and `data-state` contract unchanged (existing selectors/tests keep working) |
| NFR-3 | Cameos add no network requests, persisted state, or analytics |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | `<PixelCompanion />` with no props behaves exactly as before this track; all existing hero tests pass unmodified | FR-1 |
| AC-2 | The 404 page shows the stationary lost robot in the card; activating it shows a contextual line — arrival greeting, lost-pool line, or escalation tier per the RM-13 precedence rules | FR-2, FR-4 |
| AC-3 | Spaced activations of the lost variant cycle the six lost lines verbatim in order, then wrap | FR-2 |
| AC-4 | The footer mini is present on pages rendering `Footer`, is decorative (`aria-hidden`), and exposes no interactive element or speech text | FR-3, FR-4 |
| AC-5 | Cameo animation is stationary (no walk translation) and follows the existing reduced-motion rules | FR-5 |
| AC-6 | Full verification green including build | FR-6 |

## Edge Cases

- The lost variant's streak/greeting clocks are per-instance refs, exactly like hero; a lost robot and hero robot never share state (they never co-render, but the contract is per-component-instance regardless).
- `NotFound` also renders for thrown `notFound()` from blog/project routes — the cameo appears there too, unchanged.
- Footer variant must not introduce focusable elements or duplicate accessible names on any page.
- If a future track (RM-15) adds palettes, it extends these variants; this track adds no palette parameters.

## Dependencies

- **Tracks:** `20261211-add-pixel-companion-hero` (RM-11) and
  `20261212-add-contextual-speech-lines` (RM-13) — complete and merged
  (RM-13 merged as PR #33, commit `8c79ed4`, ancestor of this track's
  base); satisfied.
- **External:** none.

## Open Questions & Assumptions

- **Assumption (owner-approved design):** the lost variant replaces the
  `AlertTriangle` medallion rather than adding a second icon row — one
  focal cameo in the card.
- **Assumption:** reusing the identical greeting/escalation strings across
  variants (only the generic pool differs) reads intentionally, not lazy;
  both are named constants if a later track wants divergence.
- **Assumption:** footer placement beside the status line reads as part of
  the status cluster; exact flex spacing is an implementation detail
  within that placement.

## References

- Roadmap RM-14 (`conductor/roadmap.md`)
- `src/components/features/home/PixelCompanion.tsx` (contextual speech engine, RM-13)
- `src/components/NotFound.tsx` (404 card + alert medallion)
- `src/components/layout/Footer.tsx` (footer content + status line)

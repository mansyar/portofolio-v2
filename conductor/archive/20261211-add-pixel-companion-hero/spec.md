# Add pixel companion character to the hero — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Add a small terminal-robot pixel companion to the home hero: it stands on
the hero terminal window's top edge, idles with a bob/blink loop,
occasionally walks a short distance along the edge, and reacts to
activation with rotating speech lines. Sprite frames are authored as px
recipes and exported through the px engine, so the mascot is itself a
portfolio artifact. Promoted from roadmap RM-11 (feature, medium).

## Problem / Motivation

The hero's motion budget is timid: one 300ms page fade-in, a blinking
cursor, and a subtle scanline — then the page is completely still. Nothing
on the site has personality, and recruiters remember distinctive details,
not fade-ins. A small character gives the terminal-themed hero a living
focal point at trivial runtime cost, and producing its sprite with px (the
agent-first pixel engine from a previous post) turns the asset itself into
cross-promoting proof of work.

## Goals & Success Metrics

- **Goal:** A px-authored robot companion animates idle/walk cycles on the
  hero terminal edge, reacts to activation with speech, and degrades to a
  static frame under reduced motion.
- **Metric:** Sheet PNG committed and reproducible from the recorded recipe;
  component tests cover activation/speech and reduced-motion behavior; no
  layout shift in the hero (deterministic heights preserved).

## Scope

### In Scope

- px recipe for a front-facing terminal robot: idle frames (bob/blink,
  ×2) and walk frames (leg shuffle ×4), exported as a single-row sheet PNG
  via the px CLI, committed at `public/companion-sheet.png`; recipe and
  export provenance (px version + command) recorded in track evidence.
- `PixelCompanion` component placed on the hero terminal window's top edge
  (inside the existing relative wrapper, outside `TerminalWindow` so its
  `overflow-hidden` cannot clip the companion).
- Idle bob animation, periodic walk along the edge with rest pauses, and
  click/Enter/Space speech-line cycling with a bubble.
- Reduced-motion static behavior and responsive inheritance (the terminal
  column is `hidden lg:block`; the companion hides with it).
- Tests for activation/speech, walk/idle class behavior, and
  reduced-motion static rendering.

### Out of Scope

- Interactive terminal commands (a possible follow-up track).
- Scroll reveals or other page-wide motion changes.
- Cursor-following or viewport-corner follower placement.
- Sound effects of any kind.
- Changes to px itself (recipes are authored with the shipped engine).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Sprite authored with px: robot idle (×2) and walk (×4) frames defined as a px recipe, exported as a single-row sheet PNG via the px CLI; sheet committed at `public/companion-sheet.png`; recipe file and export provenance (command + px version) preserved in track evidence so the asset is reproducible | must |
| FR-2 | `PixelCompanion` renders on the hero terminal window's top edge (sibling of `TerminalWindow` inside the existing relative wrapper, never clipped by the window's `overflow-hidden`), `image-rendering: pixelated`, displayed at roughly 48–64px, and never obscuring terminal text | must |
| FR-3 | Idle animation: 2-frame bob/blink loop via stepped sprite cycling (transform/background-position only) | must |
| FR-4 | Walk behavior: periodically the companion shuffles a short distance left/right along the terminal top edge using walk frames, pausing at rest between walks; front-facing design so no direction-flip logic is needed | must |
| FR-5 | Reactions: activating the companion (click, Enter, or Space) cycles short speech lines in a bubble (terminal-robot voice, roughly six lines, professional); the bubble auto-hides after a few seconds; the companion is a keyboard-focusable button with a visible focus ring | must |
| FR-6 | Accessibility and responsiveness: under `prefers-reduced-motion` the companion is a static frame with no bob/walk (speech activation still works); speech is announced via `aria-live="polite"` on activation only; the companion inherits the terminal column's `hidden lg:block` behavior | must |
| FR-7 | Fallback: if the px CLI is unavailable in the executor environment, a deterministic script-drawn sheet may be substituted with identical frames/animations, and the deviation plus reason recorded in evidence | should |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | One small PNG asset; no new dependencies |
| NFR-2 | Zero layout shift: the companion is absolutely positioned within the existing layout boxes and reserves no additional flow space |
| NFR-3 | Animations use transform/opacity/background-position steps only — no layout-affecting properties, no heavy intervals |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Sheet PNG exists with idle and walk frames; the px recipe passes px verification (output recorded) or the FR-7 fallback deviation is recorded; provenance (px version + export command) is in evidence | FR-1, FR-7 |
| AC-2 | Hero renders the companion on the terminal window edge at `lg` widths and not below `lg` (existing column visibility) | FR-2, FR-6 |
| AC-3 | Component test: activation cycles speech lines and updates the `aria-live` text; idle/walk animation classes or styles are present | FR-3, FR-4, FR-5 |
| AC-4 | Reduced-motion: CSS media query disables bob/walk (static frame) and the component respects it (test or CSS grep evidence); speech activation still works | FR-6 |
| AC-5 | Full verification passes (`pnpm test` including new tests; `pnpm build` at the final phase) | FR-3–FR-6 |
| AC-6 | Provenance recorded: px version, export command, and recipe location (or fallback script path) in phase evidence | FR-1, FR-7 |

## Edge Cases

- The terminal column is `hidden lg:block`: below `lg` the companion must
  not appear, overflow, or reserve space.
- `TerminalWindow` has `overflow-hidden`: placement outside it (wrapper
  sibling) is required so walk/bubble are never clipped by the window.
- Speech bubble near viewport edges on narrow `lg` widths must not cause
  horizontal scroll (the hero section is `overflow-hidden` already).
- Reduced-motion users activating speech still get the bubble (no motion
  involved in the text change itself).
- Sprite sheet transparency: the robot renders on transparent background
  so it sits cleanly on both themes' terminal surfaces.

## Dependencies

- **Tracks:** none.
- **External:** the px checkout/CLI on this machine (`D:\Projects\px`) for
  recipe authoring and export (with the FR-7 fallback if unavailable in
  the executor environment).

## Open Questions & Assumptions

- **Assumption:** a front-facing robot with a leg-shuffle walk reads well
  moving sideways at small size (no directional frames needed).
- **Assumption:** the px recipe + export metadata preserved in track
  evidence is sufficient provenance; the recipe does not need a permanent
  home in this repo beyond the track archive.
- **Assumption:** speech lines are static strings in the component (no CMS
  editing) for this track.

## References

- Roadmap RM-11 (`conductor/roadmap.md`)
- Hero composition: `src/routes/index.tsx`, `src/components/ui/terminal-window.tsx`
- px engine: `https://github.com/mansyar/px` (recipe format, frames/sheet export)
- Blog: `/blog/agents-need-calipers-not-canvases` (px introduction, cross-link candidate)

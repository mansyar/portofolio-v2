# Add wrapper hop reaction to pixel companion — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Give the pixel companion a physical reaction: when its speech bubble
appears, the robot does one small hop — with the bubble moving in lockstep
so the tail never disconnects. Achieved by wrapping sprite and bubble in a
single inner element whose transform carries the hop, leaving the existing
walk (button) and bob/frame (sprite) timelines untouched. Promoted from
roadmap RM-12 (feature, medium), following RM-11.

## Problem / Motivation

Activation currently only fades in the speech bubble; the sprite keeps
idling/walking underneath it, disconnected from its own speech. A naive
sprite-only hop would make it worse: the bubble is positioned relative to
the button (`bottom: calc(100% + 8px)`), so a sprite-only transform would
stretch the bubble-to-head gap on every bounce and read as jitter. The hop
must move sprite and bubble together, exactly once per bubble show.

## Goals & Success Metrics

- **Goal:** Activating the companion produces one small synchronized hop
  (robot + bubble + tail) as the bubble appears, settling back to the
  existing idle/walk behavior.
- **Metric:** Component tests pin the wrapper structure and speaking-state
  behavior; CSS evidence shows the hop keyframes, selector, and
  reduced-motion override; walk/bob rules byte-unchanged.

## Scope

### In Scope

- DOM restructure: sprite and bubble wrapped in one inner wrapper element
  inside the button; the bubble's positioned ancestor becomes the wrapper
  with geometry identical to today (button has no padding, so the visual
  anchor is unchanged when not hopping).
- Hop animation on the wrapper, active only while `data-state="speaking"`:
  ~320ms stepped double-bounce of ~6px (2 source px at 3× display),
  iteration count 1 per bubble show.
- Reduced-motion disabling of the hop (with existing bob/walk disabling).
- Tests and CSS evidence for the above.

### Out of Scope

- Sprite sheet changes (frames, timing, and asset are untouched).
- Hop looping while the bubble is visible, or restarting on repeated
  activations while already speaking.
- Walk/idle timeline redesign (the 10s shared timeline is unchanged).
- Speech line content changes (RM-13 owns contextual lines).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | DOM restructure: an inner wrapper element inside the button contains both the sprite span and the bubble span; the bubble is positioned relative to the wrapper; resting geometry (position, size, tail placement) is pixel-identical to before the restructure | must |
| FR-2 | Hop: while `data-state="speaking"`, the wrapper plays a ~320ms stepped double-bounce of ~6px exactly once per bubble show (animation iteration count 1, started by the state transition); sprite and bubble translate together so the bubble tail gap never changes | must |
| FR-3 | Non-interference: the button's walk-position animation and the sprite's bob/frame-timeline animations are unchanged; the hop composes on the wrapper's transform without overriding either | must |
| FR-4 | Repeated activations while the bubble is already visible cycle speech lines without restarting the hop (state remains `speaking`) | must |
| FR-5 | Reduced motion: under `prefers-reduced-motion`, the wrapper hop is disabled together with the existing bob/walk disabling; speech activation and bubble visibility still work | must |
| FR-6 | Tests and evidence: component tests pin wrapper structure and speaking-state behavior; CSS greps evidence the hop keyframes, the `[data-state="speaking"]` selector, and the reduced-motion override; full gate green including build | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Sprite sheet (`public/companion-sheet.png`) and its geometry are untouched |
| NFR-2 | Transform-only animation; no layout shift (wrapper is exactly the button's content box) |
| NFR-3 | No new dependencies |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Component test: the wrapper element exists and contains both sprite and bubble; resting geometry classes/structure are unchanged | FR-1 |
| AC-2 | CSS evidence: hop keyframes exist with ~6px double-bounce, ~320ms, iteration 1, gated on `[data-state="speaking"]` applied to the wrapper | FR-2 |
| AC-3 | Diff evidence: button walk-position and sprite bob/timeline rules are unchanged (only the wrapper addition + hop rules + bubble anchor retarget) | FR-3 |
| AC-4 | Reduced-motion CSS disables the wrapper hop animation (grep evidence); component test confirms speech activation still sets the speaking state | FR-5 |
| AC-5 | Full verification passes (`pnpm test` including updated companion tests; `pnpm build` at the final phase) | FR-6 |

FR-4 is verified by the speech-cycling component test in
`PixelCompanion.test.tsx`, which asserts the wrapper node is not remounted
across repeated activations while `data-state` stays `speaking` (no hop restart).

## Edge Cases

- Activation during a walk segment: the hop (wrapper transform) composes
  with the button's horizontal walk transform — vertical hop plus shuffle
  at 6px amplitude remains readable and the bubble tracks throughout.
- Rapid re-activation after the bubble auto-hides: state transitions
  `idle → speaking` again, so the hop replays — intended.
- The bubble lives inside the wrapper now: `visibility`/`opacity`
  transition on the bubble itself is unchanged, and `pointer-events: none`
  still applies.
- Below `lg` the whole terminal column (and companion) remains hidden, as
  before.

## Dependencies

- **Tracks:** `20261211-add-pixel-companion-hero` (RM-11) — complete and
  merged; satisfied.
- **External:** none.

## Open Questions & Assumptions

- **Assumption:** because the button has no padding and the sprite defines
  its box, anchoring the bubble to the wrapper (same dimensions) is
  pixel-identical to anchoring it to the button.
- **Assumption:** a single hop per bubble show (not per line cycle) is the
  desired feel — subsequent clicks while speaking change the line only.

## References

- Roadmap RM-12 (`conductor/roadmap.md`)
- `src/components/features/home/PixelCompanion.tsx` and `PixelCompanion.css` (RM-11)
- Blog: `/blog/the-tower-watches-itself` (workflow context, optional cross-link)

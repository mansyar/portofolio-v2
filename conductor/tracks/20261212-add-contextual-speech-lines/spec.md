# Add contextual speech lines to pixel companion — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Make the pixel companion's speech contextual: an arrival greeting by local
time of day, the existing generic line cycle for spaced activations, and a
click-escalation sequence for rapid activations. Promoted from roadmap
RM-13 (feature, low), following RM-11 (sprite/companion) and RM-12 (hop).

## Problem / Motivation

The companion's six speech lines cycle blindly: the third click says the
same thing as the first, whether it is the first hello in an hour or the
ninth boop in ten seconds. Personality lives in reactions, and the current
rotation has none — greetings don't greet, and enthusiasm isn't answered.

## Goals & Success Metrics

- **Goal:** Speech selection reflects arrival, spacing, and rapid-fire
  clicking, with the exact strings locked below.
- **Metric:** Tests pin greeting by hour band, generic-cycle order for
  spaced activations, escalation tiers and cap, and idle reset behavior.

## Scope

### In Scope

- Selection logic in `PixelCompanion`: arrival greeting (local hour),
  spaced-activation generic cycle (existing six lines, verbatim, in order),
  rapid-click escalation tiers with cap, and reset windows.
- Tests with mocked system time / fake timers for all selection paths.
- Preservation of existing bubble timing (3.2s auto-hide), hop behavior
  (once per bubble show), walk/bob timelines, and reduced-motion path.

### Out of Scope

- Hover-triggered lines or section-aware remarks (clicks + time only).
- CMS-editable lines (strings are locked in this spec for this track).
- Sprite/asset changes (RM-15 owns palette variants).
- Sound, counters persisted across sessions, or analytics on clicks.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Arrival greeting: the first activation after mount, or after ≥4h since the previous activation, shows a time-of-day greeting by local hour — `morning, human.` before 12:00, `afternoon, human.` 12:00–16:59, `evening, human.` from 17:00 — instead of a generic line | must |
| FR-2 | Spaced activations: an activation ≥10s after the previous one (and not an arrival per FR-1) shows the next generic line from the existing cycle, verbatim and in order: `hello, world.`, `$ whoami`, `uptime: delighted to meet you`, `ready when you are.`, `$ ls feelings`, `no bugs found. today.`, then wraps | must |
| FR-3 | Click escalation: activations within <10s of the previous form a streak — the 2nd activation of a streak shows `boop.`, the 3rd `boop boop.`, the 4th and every subsequent rapid activation `okay, that's enough boops.` (capped, repeats verbatim). Escalation takes precedence over greeting/generic lines while streaking; the streak resets after ≥10s idle | must |
| FR-4 | Existing behavior preserved: bubble shows/hides with the 3.2s auto-hide; the wrapper hop plays once per bubble show and does not restart on subsequent activations while speaking; walk/bob timelines untouched; reduced-motion behavior unchanged (speech still works) | must |
| FR-5 | Deterministic selection: line choice is a pure function of (local hour, time since last activation, streak count, generic-cycle index) held in refs — no stored state beyond the component instance, no new timers beyond the existing hide timer (plus any reset bookkeeping that cleans up on unmount) | must |
| FR-6 | Tests: mocked system time for the three greeting bands; fake-timer tests for spaced generic cycling, escalation tiers and cap, idle reset back to greeting/generic, and bubble show/hide regression | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No new dependencies; sprite sheet and CSS timelines untouched |
| NFR-2 | `aria-live="polite"` announcement behavior unchanged — whatever line is selected is announced on activation |
| NFR-3 | No persisted click analytics or cross-session memory |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | First activation with mocked local time 09:00 shows `morning, human.`; 13:00 shows `afternoon, human.`; 19:00 shows `evening, human.` | FR-1 |
| AC-2 | Spaced activations (≥10s apart, after the arrival greeting) cycle the original six generic lines verbatim in order, then wrap | FR-2 |
| AC-3 | Rapid activations (<10s apart) show `boop.`, then `boop boop.`, then `okay, that's enough boops.` and stay capped on further rapid clicks | FR-3 |
| AC-4 | After ≥10s idle, the next activation leaves the escalation path (greeting if ≥4h since previous, otherwise the next generic line) | FR-1, FR-2, FR-3 |
| AC-5 | Existing bubble/hop/reduced-motion tests still pass; full verification green including build | FR-4, FR-6 |

## Edge Cases

- Activation exactly at streak/greeting boundaries (10s, 4h, 12:00/17:00) follows the stated inequalities (`<10s` streak, `≥10s` reset, `<12` morning, `12–16:59` afternoon, `≥17` evening).
- The arrival greeting consumes the activation (it is that activation's line); the generic cycle resumes on the next spaced activation in order, unshifted by greetings/escalations in between.
- Rapid clicks while the bubble is visible change the line in place; the hop does not restart (RM-12 behavior preserved) and the 3.2s hide timer restarts from the latest activation as today.
- Local time derives from the viewer's clock (`new Date()`), consistent with the companion's client-only rendering.

## Dependencies

- **Tracks:** `20261211-add-pixel-companion-hero` (RM-11) and
  `20261212-add-wrapper-hop-reaction` (RM-12) — complete and merged;
  satisfied.
- **External:** none.

## Open Questions & Assumptions

- **Assumption:** greeting/escalation/generic precedence (escalation > arrival greeting > generic cycle) matches the owner-approved design from scoping.
- **Assumption:** the 10s streak window and 4h arrival threshold read well in practice; both are named constants in the component, tunable later without redesign.
- **Assumption:** exact strings locked above are final for this track (punctuation included: `boop.`, `boop boop.`, `okay, that's enough boops.`).

## References

- Roadmap RM-13 (`conductor/roadmap.md`)
- `src/components/features/home/PixelCompanion.tsx` (current speech cycle)
- Blog: `/blog/the-tower-watches-itself` (workflow context, optional cross-link)

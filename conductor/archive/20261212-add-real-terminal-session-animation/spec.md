# Make hero terminal animate like a real terminal session — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Replace the hero terminal's type-pause-erase command carousel (which sits
above one static profile block) with a scripted, animation-only terminal
session: each command is typed at the prompt beneath the current result,
then commits — replacing the whole terminal content with the command line
at the top and its own output below it. Every command+output pair fits
entirely inside the fixed terminal screen; nothing scrolls, clips, or
accumulates. After the last command the screen clears and the loop
restarts. Direct owner feedback on the RM-17 terminal animation.

## Problem / Motivation

Today the hero terminal types `cat me.ts`, erases it, types `ls projects`,
erases it, types `whoami` — above a single static `interface Developer`
block that never changes. Two of the three commands produce no output, and
the erase-and-retype loop reads as a text carousel, not a terminal. A real
terminal session types a command at the prompt, executes it, and shows
*that command's* result; the result should change with every command, and
each result must fit the terminal screen.

## Goals & Success Metrics

- **Goal:** The hero terminal plays a believable looping session —
  `cat me.ts` → profile interface, `ls projects` → top-5 featured
  projects (live data), `whoami` → identity lines — with the whole screen
  replaced per command and every pair fully visible.
- **Metric:** Fake-timer tests walk the full loop (typing, commit/replace,
  clear-restart, unmount cleanup) and pin the `ls` top-5 mapping and the
  reduced-motion static transcript.

## Scope

### In Scope

- New `TerminalSession` component (animation only — no real input element)
  with a scripted timer state machine.
- Fixed-height terminal viewport that fits the tallest transient state;
  whole-screen replace transition per command; clear-and-restart loop.
- Hero wiring in `src/routes/index.tsx`: replace the terminal
  `TypingEffect` + static `CodeBlock` + bottom prompt with
  `TerminalSession`, fed live top-5 project titles from
  `api.projects.listFeatured`.
- `aria-hidden` animated transcript with visually-hidden static profile
  text; reduced-motion static stacked transcript.
- Session/mapping/reduced-motion tests; update the index source-pin test
  for the replaced terminal line.

### Out of Scope

- A real interactive terminal (this is decoration; commands are scripted).
- Scrollback accumulation/history across commands (explicitly revised out:
  each result replaces the whole screen and must fit it).
- Changes to the heading roles `TypingEffect`, `PixelCompanion`, or
  `TerminalWindow` chrome.
- Typing the outputs character-by-character (outputs appear as blocks on
  commit, like real terminal output).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Replace-per-command session (animation only, no `<input>`): type the current command char-by-char (~50ms/char) at the prompt rendered beneath the current result (first cycle: prompt at the top of the empty screen); short pause; commit replaces the **whole** terminal content with the committed command line at the top and its output below; hold; next command types at a new prompt under that output. After the `whoami` pair + final blinking prompt, pause (~3.5s), clear the screen, and restart from `cat me.ts`. Single timer chain, cleaned up on unmount | must |
| FR-2 | Fitted viewport: a fixed-height terminal viewport equal to the tallest transient state — the `cat` pair (command + 7 output lines) plus the next command typing line = 9 lines. Every pair fits fully with margin: no scrolling, no clipped lines, no accumulation across commands. Reserved height is constant, so hero layout never shifts; `TerminalWindow` chrome unchanged | must |
| FR-3 | Per-command output on commit: `cat me.ts` → the existing numbered `interface Developer` block verbatim (same lines, same `CodeBlock` rendering); `ls projects` → titles of the top 5 featured projects from `api.projects.listFeatured` (the same query the Projects section reads), one plain line each — fewer than 5 featured projects lists all of them, zero prints no output lines; `whoami` → exactly two lines: `muhammad-ansyar` and `full-stack developer · react · convex · devops` | must |
| FR-4 | Live prompt rendering: while typing, the prompt line shows `$`, the in-progress command, and a block cursor; between commands it sits directly under the current output; the committed command line renders at the top of the replaced screen; the final state shows `$` with the blinking block cursor | must |
| FR-5 | Accessibility: the animated transcript is `aria-hidden` (decorative, matching today's wrapper); visually-hidden static text preserves today's accessible profile content (name/role/stack lines). Under `prefers-reduced-motion`: no typing/replace/loop — all three command+output pairs render statically stacked in natural flow (viewport height grows in this mode only) | must |
| FR-6 | Non-regression: the heading roles `TypingEffect` (separate usage in `index.tsx`), `PixelCompanion`, and `TerminalWindow` chrome are untouched; animated-mode hero heights are unchanged | must |
| FR-7 | Tests: fake-timer walkthrough of the loop (char-by-char typing at the under-result prompt, commit/replace transitions with each pair wholly visible, final clear-restart, unmount cleanup); `ls` mapping (top-5 slice, fewer, zero); reduced-motion static stacked transcript; the `index.tsx` source-pin test updated for the terminal line (roles pin intact) | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No new dependencies; no new network requests (`listFeatured` is already read by the Projects section). The terminal subtree sits under its own Suspense boundary with a fixed-height fallback so the hero never blocks or shifts on data |
| NFR-2 | Animation timing constants (type speed, commit pause, hold, final pause) are named component constants pinned by tests |
| NFR-3 | `TypingEffect` component itself is unchanged (the heading roles usage keeps working as-is) |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Fake-timer walkthrough visits each command+output pair wholly visible in fixed order (`cat me.ts` → interface, `ls projects` → titles, `whoami` → identity), with whole-screen replace transitions between them | FR-1, FR-3 |
| AC-2 | After the final pause the screen clears and `cat me.ts` starts retyping at the top prompt | FR-1 |
| AC-3 | `ls projects` output is exactly the first 5 featured titles; with 3 featured projects it prints 3 lines; with 0 it commits with no output lines | FR-3 |
| AC-4 | The viewport height fits the tallest transient state (9 lines) with no pair ever overflowing, scrolling, or clipping; hero layout height is unchanged in animated mode | FR-2, FR-6 |
| AC-5 | Reduced-motion renders all three pairs stacked statically with no timers running | FR-5 |
| AC-6 | Heading roles typing, companion, and existing UI tests pass (source-pin updated only for the terminal line); full verification green including build | FR-6, FR-7 |

## Edge Cases

- Featured projects change in the CMS while a session loops: lines come from the live `listFeatured` query result on each render cycle; the component does not snapshot titles at mount beyond normal query behavior.
- Very long project titles wrap or truncate within the terminal line (CSS `whitespace-pre`/overflow rules of the terminal content apply; the fixed viewport must not grow).
- The first cycle types `cat me.ts` at the top of an empty screen — no previous result is shown before it.
- Unmount mid-type or mid-hold cancels all pending timers (no setState after unmount, no leaked loop).

## Dependencies

- **Tracks:** `20261212-add-looping-role-rotation` (RM-17, complete and
  merged — its heading-roles usage is explicitly preserved) and
  `20261211-add-pixel-companion-hero` (RM-11, complete and merged);
  satisfied. Runs parallel to `20261212-add-pixel-companion-cameos`
  (RM-14) under the control tower; file surfaces are disjoint
  (RM-14: companion/`NotFound`/`Footer`; this track: hero terminal).
- **External:** none (`api.projects.listFeatured` already exists).

## Open Questions & Assumptions

- **Assumption (owner-approved design, revised in review):** whole-screen
  replace per command — each result fits the terminal screen — instead of
  accumulating scrollback. The committed command "going up" is realized as
  the new pair rendering command-at-top after each commit.
- **Assumption:** outputs appearing as blocks on commit (not typed
  line-by-line) matches real terminal execution; typing applies to
  commands only.
- **Assumption:** the `cat` output keeps its numbered `CodeBlock`
  rendering (today's look) while `ls`/`whoami` outputs are plain lines.
- **Assumption:** timings (~50ms/char, ~3.5s final pause) preserve the
  current calm pacing; all are named constants tunable later.

## References

- Owner feedback (2026-12-12): real-terminal behavior — type command at
  the input first, result changes per command, each result fits the
  terminal screen; animation only, no real input
- `src/routes/index.tsx` (hero terminal block, lines 88–108)
- `src/components/ui/typing-effect.tsx` (roles loop — untouched by this track)
- `src/components/ui/terminal-window.tsx` (`TerminalWindow`, `CodeBlock`)
- `src/components/features/home/ProjectsSection.tsx` (`listFeatured` source)

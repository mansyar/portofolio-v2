# Add looping role rotation to hero TypingEffect — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Extend `TypingEffect` from a one-shot startup reveal into a looping
type → pause → erase → next-phrase cycler, and wire it into both hero spots
that use it: the h1 role line rotates three roles, and the hero terminal's
typed command cycles three commands. Single-phrase usage keeps today's
exact behavior. Promoted from roadmap RM-17 (feature, low).

## Problem / Motivation

Investigation of the current component showed the typing animation runs
exactly once: a `useEffect` sets CSS timing variables on mount and a
`steps()` reveal plays to completion (`forwards` fill), with only the
cursor blink looping. The component accepts a single `text` prop — there
is no phrases, erase, or cycle concept — so the hero role line is static
forever after its 1.5s entrance. A rotating role line is the standard
typing-effect behavior users expect, and the component needs a real loop
engine to support it.

## Goals & Success Metrics

- **Goal:** Hero role rotates through three roles with type/pause/erase
  cycling; hero terminal command cycles ambiently; single-text usage is
  unchanged.
- **Metric:** Fake-timer tests prove type→pause→erase→wrap progression and
  reduced-motion static rendering; no layout shift between phrases of
  different lengths.

## Scope

### In Scope

- `TypingEffect` loop support: optional `phrases`, `pauseMs`, `eraseSpeed`
  props with a timer-driven state machine (type, hold, erase, advance,
  wrap) and unmount cleanup.
- Hero wiring: h1 rotates `DevOps Engineer` → `Full-Stack Developer` →
  `Creative Technologist`; screen-reader-only full role list in the h1.
- Terminal wiring: hero terminal typed line cycles `cat me.ts` →
  `ls projects` → `whoami` (static code block below unchanged).
- Longest-phrase ghost sizing to prevent layout shift between phrases.
- Tests for progression, backward compatibility, and reduced motion.

### Out of Scope

- Typing-sound or blinking changes (cursor behavior unchanged).
- Syncing terminal command output to the typed command (ambient loop only).
- Changes to other hero animations (page fade-in, companion timelines).
- User-configurable phrases via CMS (hardcoded in the route/component).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Loop engine: optional `phrases` prop (array of ≥1 strings) with type → pause → erase → next cycling. Configurable `pauseMs` (default ~2000) and `eraseSpeed` (default ~35ms/char); `speed`/`startDelay` semantics preserved for the first phrase. When `phrases` is absent or single-entry, behavior is exactly today's one-shot CSS reveal (backward compatible for existing callers/tests) | must |
| FR-2 | Hero wiring: the h1 role cycles `DevOps Engineer` → `Full-Stack Developer` → `Creative Technologist` → loop, at the current 100ms/char typing speed; the animated span is `aria-hidden="true"` and an `sr-only` span inside the h1 carries the full role list so assistive technology receives the complete heading | must |
| FR-3 | Terminal wiring: the hero terminal's typed line cycles `cat me.ts` → `ls projects` → `whoami` using the loop props (faster type speed as today); the static `CodeBlock` below the typed line is unchanged | must |
| FR-4 | Layout stability: reserved width is driven by the longest phrase (ghost element sized to the longest entry in loop mode, to `text` in single mode) so rotation never shifts surrounding layout; the cursor keeps blinking in loop mode | must |
| FR-5 | Reduced motion: under `prefers-reduced-motion` the component renders the first phrase (or `text`) fully and statically — no typing/erasing timers and no cursor — in both loop and single modes, matching today's media-query behavior | must |
| FR-6 | Timer hygiene: all timers are cleaned up on unmount; no state updates after unmount; remounting restarts cleanly from the first phrase | must |
| FR-7 | Tests: fake-timer unit tests for progression (characters appear at type speed, pause holds, erase at erase speed, wrap after last), single-mode backward compatibility, reduced-motion static rendering, and hero/terminal wiring including the sr-only role list | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | No new dependencies (React state/timers only) |
| NFR-2 | No layout shift between phrases (CLS-safe ghost sizing per FR-4) |
| NFR-3 | Loop text is decorative motion over static content: reduced-motion and screen-reader paths receive the complete information without animation |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Loop progression test: characters appear at type speed, the completed phrase holds for `pauseMs`, erases at `eraseSpeed`, the next phrase begins, and the cycle wraps after the last phrase | FR-1 |
| AC-2 | Single-`text` mode behavior and existing tests pass unchanged | FR-1 |
| AC-3 | Hero renders the rotating roles with an `sr-only` full list; terminal cycles the three commands (route/component tests) | FR-2, FR-3 |
| AC-4 | Reduced-motion test: first phrase rendered statically with no cursor and no timers advancing it | FR-5 |
| AC-5 | Longest-phrase ghost sizing present so phrases of different lengths do not change the reserved width | FR-4 |
| AC-6 | Full verification passes (`pnpm test` including new tests; `pnpm build` at the final phase) | FR-7 |

## Edge Cases

- Phrases of very different lengths: ghost width follows the longest, so
  shorter phrases do not collapse the line box.
- Rapid unmount/remount (route navigation): timers cleaned up, no leaked
  intervals or post-unmount state updates.
- Empty or single-entry `phrases`: falls back to single-shot behavior
  (treated as `text` mode) without error.
- The terminal command loop is ambient: output below does not change per
  command (accepted scope, FR-3).

## Dependencies

- **Tracks:** none.
- **External:** none.

## Open Questions & Assumptions

- **Assumption:** JS-driven typing (state/timers) for loop mode is
  acceptable even though single mode is CSS-driven; the two paths coexist
  behind the `phrases` prop boundary.
- **Assumption:** terminal command cycling is ambient-only (no output
  syncing) for this track.
- **Assumption:** erase speed defaults (~35ms/char) and pause (~2000ms)
  read well at hero sizes; both are props, tunable later without redesign.

## References

- Roadmap RM-17 (`conductor/roadmap.md`)
- `src/components/ui/typing-effect.tsx` and `typing-effect.css`
- `src/routes/index.tsx` (hero h1 and terminal typed line)

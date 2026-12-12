# Add looping role rotation to hero TypingEffect — Implementation Plan

> **Branch:** `feat/20261212-add-looping-role-rotation`
> **Base:** `main` @ `221a8ce02c8da3d60f53a2130ad98cd41b9aeaeb`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Loop engine in TypingEffect

- **Goal:** `TypingEffect` supports a phrases loop (type/pause/erase/cycle)
  with reduced-motion static rendering and longest-phrase ghost sizing,
  while single-text mode keeps today's exact behavior.
- **Depends on:** none
- **Covers:** FR-1, FR-4, FR-5, FR-6, AC-1, AC-2, AC-4, AC-5
- **Touches:** `src/components/ui/typing-effect.tsx`, `src/components/ui/typing-effect.css`,
  `src/components/ui/__tests__/typing-effect.test.tsx`,
  `conductor/tracks/20261212-add-looping-role-rotation/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

**Result:** verified
**Checkpoint:** d9266b0
**Evidence:** conductor/tracks/20261212-add-looping-role-rotation/verification/phase-1.md

- [x] **P1.T1: Loop state machine** — covers: FR-1, FR-6 — add optional `phrases`, `pauseMs` (default ~2000), and `eraseSpeed` (default ~35) props; when `phrases` has >1 entries, drive typing with timers (type at `speed`, hold `pauseMs`, erase at `eraseSpeed`, advance, wrap), clean up all timers on unmount, and leave the single-`text` CSS reveal path untouched for backward compatibility
- [x] **P1.T2: Ghost sizing and reduced motion** — covers: FR-4, FR-5 — size the ghost/reserved width from the longest phrase in loop mode (from `text` in single mode), keep the cursor blink in loop mode, and render the first phrase statically with no timers/cursor under `prefers-reduced-motion` (CSS media query and/or matchMedia, consistent with the existing component behavior)
- [x] **P1.T3: Engine tests** — covers: FR-7 — add/extend `typing-effect.test.tsx` with fake timers: character progression at type speed, pause hold, erase at erase speed, wrap to first phrase, single-mode backward compatibility, and reduced-motion static rendering (no advancing timers)

## Phase 2: Hero and terminal wiring

- **Goal:** Hero h1 rotates the three roles (sr-only full list) and the
  hero terminal cycles its three commands; full gate green including build.
- **Depends on:** Phase 1
- **Covers:** FR-2, FR-3, AC-3, AC-6
- **Touches:** `src/routes/index.tsx`, `src/components/ui/__tests__/typing-effect.test.tsx`,
  `conductor/tracks/20261212-add-looping-role-rotation/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

**Result:** verified
**Checkpoint:** b44a8bd
**Evidence:** conductor/tracks/20261212-add-looping-role-rotation/verification/phase-2.md

- [x] **P2.T1: Hero and terminal wiring** — covers: FR-2, FR-3 — in `src/routes/index.tsx`, pass the h1 role rotation (`DevOps Engineer`, `Full-Stack Developer`, `Creative Technologist`) with `aria-hidden` on the animated span plus an `sr-only` span carrying the full role list, and pass the terminal command cycle (`cat me.ts`, `ls projects`, `whoami`) at its current speed; the static `CodeBlock` is unchanged
- [x] **P2.T2: Wiring tests and final verification** — covers: FR-7 — extend route/component tests for the sr-only role list and terminal phrase cycling hooks, then run the full Phase 2 Verification including build and record results in phase evidence

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes
-->

## Phase R1: Review Fixes

- **Goal:** Resolve review findings F1, F2, F3, F4, F5.
- **Depends on:** Phase 2
- **Covers:** F1, F2, F3, F4, F5
- **Touches:** `src/routes/index.tsx`, `src/components/ui/typing-effect.tsx`, `src/components/ui/__tests__/typing-effect.test.tsx`, `conductor/tracks/20261212-add-looping-role-rotation/verification/phase-R1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` (F1 additionally verified by primary CDP layout re-measurement)
- **Status:** verified

**Result:** verified
**Checkpoint:** d4b386c
**Evidence:** conductor/tracks/20261212-add-looping-role-rotation/verification/phase-R1.md

- [x] **R1.T1: Fit hero role ghost inside its column (F1)** - covers: F1 - give the hero orange role span a responsive font-size cascade so the longest-phrase ghost fits the column at 360/1024/1280/1440 without clipping or terminal overlap (starting point `text-2xl md:text-5xl lg:text-[2.625rem] xl:text-[3.5rem]`); phrases and name sizes unchanged
- [x] **R1.T2: Content-stable loop effect (F2)** - covers: F2 - stabilize the loop effect by phrases content (joined key + ref, or memoized normalization) so a new array with identical contents does not restart the cycle; add a rerender test proving mid-cycle continuation
- [x] **R1.T3: Reduced-motion first-paint sync (F4)** - covers: F4 - back `usePrefersReducedMotion` with `useSyncExternalStore` + `matchMedia` (server snapshot `false`) and correct the inaccurate comment
- [x] **R1.T4: Terminal aria-hidden wrapper (F5)** - covers: F5 - wrap the terminal `TypingEffect` in `aria-hidden="true"` like the hero span; assert it in tests
- [x] **R1.T5: Scoped route wiring assertions (F3)** - covers: F3 - replace file-global substring assertions with structurally scoped ones (aria-hidden wrapper around hero TypingEffect, sr-only span inside h1, per-element speeds, terminal aria-hidden)

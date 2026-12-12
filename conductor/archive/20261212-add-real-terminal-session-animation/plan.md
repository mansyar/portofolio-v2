# Make hero terminal animate like a real terminal session — Implementation Plan

> **Branch:** `feat/20261212-add-real-terminal-session-animation`
> **Base:** `main` @ `7c270aa710aca1ac123bb640eaf43e14658a64e1`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Terminal session animation

- **Goal:** The hero terminal plays the looping replace-per-command
  session (`cat me.ts` → `ls projects` → `whoami` → clear → restart) with
  every pair fitting the fixed screen, proven by tests.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, FR-4, FR-5, AC-1, AC-2, AC-3, AC-4, AC-5
- **Touches:** `src/components/features/home/TerminalSession.tsx`,
  `src/components/features/home/TerminalSession.css`,
  `src/components/features/home/__tests__/TerminalSession.test.tsx`,
  `src/routes/index.tsx`,
  `src/components/ui/__tests__/typing-effect.test.tsx`,
  `conductor/tracks/20261212-add-real-terminal-session-animation/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified
- **Result:** verified
- **Checkpoint:** 91c5eee
- **Evidence:** conductor/tracks/20261212-add-real-terminal-session-animation/verification/phase-1.md

- [x] **P1.T1: TerminalSession component** — covers: FR-1, FR-2, FR-3, FR-4, FR-5 — build the animation-only session component: single timer chain typing each command at the prompt beneath the current result, commit replacing the whole content with command-at-top + output (existing numbered `CodeBlock` rendering for `cat me.ts`, plain lines for `ls projects` titles and the two `whoami` lines), fixed 9-line fitted viewport with no scroll/clip, final-prompt pause then clear-restart, `aria-hidden` transcript with sr-only profile text, reduced-motion static stacked transcript, unmount cleanup
- [x] **P1.T2: Hero integration** — covers: FR-3, FR-6 — replace the terminal `TypingEffect` + static `CodeBlock` + bottom prompt block in `src/routes/index.tsx` with `TerminalSession` fed the top-5 `api.projects.listFeatured` titles under its own Suspense boundary (fixed-height fallback); remove now-unused imports; update the `index.tsx` source-pin in `typing-effect.test.tsx` for the terminal line only (roles pin intact)
- [x] **P1.T3: Session tests and final verification** — covers: FR-7 — add `TerminalSession.test.tsx`: fake-timer full-loop walkthrough (typing progression, replace transitions with each pair wholly visible, clear-restart, unmount cleanup), `ls` mapping (top-5 slice, fewer, zero), reduced-motion static transcript; run the full Phase 1 Verification including build and record results in phase evidence

## Phase R1: Review Fixes

- **Goal:** Resolve review findings F1, F2, F3, F4, F5 from `review.md` Round 1.
- **Depends on:** Phase 1
- **Covers:** F1, F2, F3, F4, F5
- **Touches:** `src/components/features/home/TerminalSession.tsx`,
  `src/components/features/home/TerminalSession.css`,
  `src/components/features/home/__tests__/TerminalSession.test.tsx`,
  `src/routes/index.tsx`,
  `src/components/ui/__tests__/typing-effect.test.tsx`,
  `conductor/tracks/20261212-add-real-terminal-session-animation/verification/phase-R1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified
- **Result:** verified
- **Checkpoint:** 000d5d1
- **Evidence:** conductor/tracks/20261212-add-real-terminal-session-animation/verification/phase-R1.md

- [x] **R1.T1: Resolve F1 (duplicate-title keys)** — covers: F1 — thread project `_id` through `TerminalSessionWithData` into `TerminalSession` and key `ls` lines by id; add duplicate-titles test
- [x] **R1.T2: Resolve F2 (reduced-motion fallback height)** — covers: F2 — remove viewport height/overflow from the global reduced-motion media block; extend CSS pin test
- [x] **R1.T3: Resolve F3, F4, F5 (comment + test pins)** — covers: F3, F4, F5 — fix `(FR-8)` comment to `(NFR-1)`, value-pin `COMMIT_PAUSE_MS`/`HOLD_MS`, pin the output-line truncation rule; add animated `ls` fewer/zero commit assertions closing the AC-3 partial

# Add deterministic Q&A panel to pixel companion — Implementation Plan

> **Branch:** `t3/add-deterministic-qa-panel`
> **Base:** `main` @ `d6a699e132345c493d871ed1d420a41c64b6f278`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Deterministic matcher and answer builders

- **Goal:** Pure, tested logic maps a question + live-data snapshots to a
  robot answer (text + ≤3 link chips) or the locked fallback.
- **Depends on:** none
- **Covers:** FR-2, FR-3 (pure half), FR-5, FR-6, AC-2, AC-3, AC-4, AC-7 (builder half)
- **Touches:** `src/components/features/home/companion-qa.ts`,
  `src/components/features/home/__tests__/companion-qa.test.ts`,
  `conductor/tracks/20261212-add-deterministic-qa-panel/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P1.T1: Intent matcher** — covers: FR-2 — pure module: normalization (lowercase/trim/punctuation/whitespace), weighted phrase scoring per intent (greeting, projects, blog, skills, about, contact), project-detail entity detection via featured-title substring, fixed tie-break priority, zero-score fallback; unit tests for representative phrasings per intent, drill-down match, tie-break, normalization, fallback
- [x] **P1.T2: Answer builders** — covers: FR-3, FR-5, FR-6 — pure builders mapping intent + live-data snapshots (featured projects, recent posts, visible skills, profile/experiences, public settings) to ≤3-line robot text + ≤3 link descriptors (case-study/post/résumé/social targets), greeting reuse of the RM-13 arrival line, FR-6 empty-data one-liners, and the locked FR-5 fallback copy; unit tests incl. caps and empty data

## Phase 2: Chat panel UI and hero wiring

- **Goal:** The hero companion opens an anchored accessible dialog panel
  answering from live queries; lost/footer/palette behavior untouched.
- **Depends on:** Phase 1
- **Covers:** FR-1, FR-3 (live half), FR-4, FR-7, AC-1, AC-5, AC-6, AC-7, AC-8
- **Touches:** `src/components/features/home/CompanionChatPanel.tsx`,
  `src/components/features/home/CompanionChatPanel.css`,
  `src/components/features/home/PixelCompanion.tsx`,
  `src/components/features/home/PixelCompanion.css`,
  `src/components/features/home/__tests__/PixelCompanion.test.tsx`,
  `src/components/features/home/__tests__/CompanionChatPanel.test.tsx`,
  `conductor/tracks/20261212-add-deterministic-qa-panel/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P2.T1: Panel component** — covers: FR-1 (panel half), FR-4 — anchored overlay dialog (`role="dialog"`, label, autofocus input, Esc/close, focus return, polite live region), user/robot bubbles, suggestion chips on open/fallback submitting as questions, `thinking…` pending bubble, session-only history unmounted on close, reduced-motion-safe transitions
- [x] **P2.T2: Hero wiring and live queries** — covers: FR-1 (trigger half), FR-3 (query half), FR-7 — hero activation opens the panel (replacing hero bubble; `aria-expanded`/`aria-controls` wired; greeting seed from the existing arrival helper), panel lazily loads `listFeatured`/`listRecent`/`listVisible`/`getProfile`/`getExperiences`/`getPublic` via non-suspense queries on open and feeds Phase 1 builders; lost bubble, footer cameo, palettes, and timelines untouched
- [x] **P2.T3: Component tests and final verification** — covers: FR-8 — panel tests (seed greeting at mocked hour, input + chip submit against mocked queries, answer/chips rendering, thinking state, Esc/close/focus-return, reopen reset) and revised hero expectations in `PixelCompanion.test.tsx` (lost/footer/palette cases unmodified); run the full Phase 2 Verification including build and record results in phase evidence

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

## Phase R1: Review Fixes

- **Goal:** Resolve review findings F1, F2, F3, F4.
- **Depends on:** Phase 2
- **Covers:** F1, F2, F3, F4
- **Touches:** `src/components/features/home/companion-qa.ts`, `src/components/features/home/__tests__/companion-qa.test.ts`, `src/components/features/home/PixelCompanion.tsx`, `src/components/features/home/__tests__/CompanionChatPanel.test.tsx`, `conductor/tracks/20261212-add-deterministic-qa-panel/verification/phase-R1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **R1.T1: Resolve F1 (resume href route), F2 (word-boundary phrase matching), F4 (slug-segment candidates)** — covers: F1, F2, F4
- [x] **R1.T2: Resolve F3 (single-source arrivalGreeting)** — covers: F3
- [x] **R1.T3: Re-run full verification and record phase evidence** — covers: F1, F2, F3, F4

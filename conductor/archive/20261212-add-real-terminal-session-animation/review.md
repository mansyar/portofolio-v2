# Review: Make hero terminal animate like a real terminal session

- **Track:** `20261212-add-real-terminal-session-animation`
- **Type:** `feature`
- **Branch:** `feat/20261212-add-real-terminal-session-animation`
- **Range:** `7c270aa710aca1ac123bb640eaf43e14658a64e1..91c5eee7a7516503d97dbe61f2c9038396d6aa91`
- **Date:** `2026-12-12`
- **Verdict:** `PASS` (Round 2 delta re-review: all F1–F5 resolved, no new findings; see Round 2 section)

## Summary

No Critical or High defects. The single timeout chain cleans up correctly, commits replace the whole screen, the animated 9-line viewport fits the tallest transient state, reduced-motion rendering starts no timers, the SSR reduced-motion pattern matches the established `TypingEffect` precedent, and `typing-effect.tsx`/`terminal-window.tsx` are absent from the diff. Two Medium findings (duplicate-title React keys; Suspense fallback height collapse for reduced-motion users) and three Low test/documentation gaps remain. `review.strict=true`, so all five findings go to Phase R1 (Review Fixes) with no deferrals; a delta re-review follows.

## Verification

Checks reused from `verification/integrated.md` (freshness reuse: no non-`conductor/` code changed since integrated verification at `ed87925`).

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | verification/phase-1.md (Primary verification @ `91c5eee`), verification/integrated.md |
| lint | `pnpm lint` | pass (21 pre-existing warnings in untouched files; none in touched files) | verification/phase-1.md, verification/integrated.md |
| format | `pnpm format:check` | pass | verification/phase-1.md, verification/integrated.md |
| test | `pnpm test` | pass (65 files / 376 tests) | verification/phase-1.md, verification/integrated.md |
| build | `pnpm build` | pass | verification/phase-1.md, verification/integrated.md |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1 | `src/components/features/home/__tests__/TerminalSession.test.tsx:66-146` | covered |
| FR-2 | P1.T1 | `src/components/features/home/TerminalSession.css:5-9` | partial (F2, F5) |
| FR-3 | P1.T1, P1.T2 | `TerminalSession.tsx:82-109`, `TerminalSession.test.tsx:97-100,184-198` | partial (F1; animated fewer/zero inferred) |
| FR-4 | P1.T1 | `TerminalSession.tsx:63-80`, `TerminalSession.test.tsx:66-122` | covered |
| FR-5 | P1.T1 | `TerminalSession.tsx:191-217`, `TerminalSession.test.tsx:148-198` | covered |
| FR-6 | P1.T2 | diff stat (typing-effect/terminal-window absent), `index.tsx:61-67` | covered |
| FR-7 | P1.T3 | `TerminalSession.test.tsx`, `typing-effect.test.tsx:281-311` | partial (F4, F5) |
| NFR-1 | P1.T2 | `index.tsx:34-37,100-104`, `TerminalSession.css:5-9` | partial (F2) |
| NFR-2 | P1.T1 | `TerminalSession.tsx:5-8`, `TerminalSession.test.tsx:61-64` | partial (F4) |
| NFR-3 | P1.T2 | diff stat (`typing-effect.tsx` not in diff) | covered |
| AC-1 | P1.T1, P1.T3 | `TerminalSession.test.tsx:66-122` | covered |
| AC-2 | P1.T1, P1.T3 | `TerminalSession.test.tsx:117-121` | covered |
| AC-3 | P1.T1, P1.T3 | `TerminalSession.test.tsx:97-100,184-198` | partial (animated fewer/zero to be added in R1) |
| AC-4 | P1.T1,P1.T3 | `TerminalSession.css:5-9`, `TerminalSession.test.tsx:201-218` | partial (F2, F5) |
| AC-5 | P1.T1, P1.T3 | `TerminalSession.test.tsx:166-182` | covered |
| AC-6 | P1.T2, P1.T3 | `typing-effect.test.tsx:281-311`, verification/integrated.md | covered |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- **F1 — `ls` output lines keyed by non-unique project title**
  - **File:** `src/components/features/home/TerminalSession.tsx:95-99`
  - **What:** `projectTitles.slice(...).map((title) => <div key={title} …>)`. Titles are not unique in the data model (CMS enforces slug uniqueness only; `title` is a plain `v.string()`), and `src/routes/index.tsx:36` discards `_id` by mapping to titles only. Two featured projects sharing a title produce duplicate React keys and unpredictable reconciliation when the live query updates.
  - **Why:** FR-3 feeds this list from live CMS data the owner edits; duplicate titles are reachable data.
  - **Fix:** Thread `project._id` through `TerminalSessionWithData` and key `ls` lines by `id` (mirroring `ProjectsSection.tsx:29`); update the `index.tsx` source-pin accordingly.
  - **Requirement:** FR-3
  - **Test gap:** Duplicate-titles render test asserting both lines render without a duplicate-key warning.

- **F2 — Suspense fallback collapses to height 0 under `prefers-reduced-motion`**
  - **File:** `src/components/features/home/TerminalSession.css:58-62`
  - **What:** The global reduced-motion media block sets `.terminal-session__viewport { height: auto; overflow: visible; }` for every viewport, including the empty fallback div at `src/routes/index.tsx:101`. For reduced-motion users the fallback is 0px tall, then jumps to the full stacked transcript.
  - **Why:** NFR-1 promises a fixed-height fallback so the hero never shifts on data; the reduced-motion cohort gets the largest avoidable shift.
  - **Fix:** Remove the viewport height/overflow declarations from the global media block (keep the cursor `animation: none` rule); the `.terminal-session--reduced .terminal-session__viewport` rule (lines 49–52) already implements auto height for the real reduced render.
  - **Requirement:** NFR-1
  - **Test gap:** Extend the CSS pin test to assert the media block does not set viewport `height: auto` outside the reduced-class rule.

### Low

- **F3 — Comment cites nonexistent requirement "FR-8"**
  - **File:** `src/routes/index.tsx:32-33`
  - **What:** "the terminal owns its Suspense boundary so streaming titles never block the hero (FR-8)". This spec defines FR-1…FR-7; the Suspense requirement is NFR-1.
  - **Fix:** Change `(FR-8)` to `(NFR-1)`.
  - **Requirement:** none (docs)
  - **Test gap:** none

- **F4 — Only two of four timing constants are value-pinned**
  - **File:** `src/components/features/home/__tests__/TerminalSession.test.tsx:61-64`
  - **What:** The pin test asserts `TYPE_MS` (50) and `FINAL_PAUSE_MS` (3500). `COMMIT_PAUSE_MS` and `HOLD_MS` are only used to advance timers, so changing them still passes.
  - **Fix:** Add `expect(COMMIT_PAUSE_MS).toBe(350)` and `expect(HOLD_MS).toBe(1600)`.
  - **Requirement:** NFR-2
  - **Test gap:** The fix itself.

- **F5 — Long-title truncation rule has no test pin**
  - **File:** `src/components/features/home/TerminalSession.css:22-27`
  - **What:** `.terminal-session__output-line { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }` guarantees the FR-2 long-title edge case, but the CSS pin test does not pin it and no test renders a long title.
  - **Fix:** Add a regex pin for the output-line rule following the existing CSS-pin pattern (jsdom cannot verify layout).
  - **Requirement:** FR-2
  - **Test gap:** The fix itself.

## Overrides

- <none>

## Plan compliance

Phase 1 only. All tasks P1.T1–P1.T3 marked `[x]` with Result/Checkpoint/Evidence; final diff stays within the union of Phase 1 Touches (5 code files + evidence). No silently dropped tasks. Reviewer was read-only (working tree clean after review).

## Out of scope

- Pixel-level fit at real widths (subpixel descender clipping, `whoami` line truncation at 1024px) — verified by CSS arithmetic only; no browser render in this track's verification strategy.
- Behavioral test of a mid-session reduced-motion flip — verified by code inspection against the `TypingEffect` precedent; existing test mocks use no-op listeners.
- `pnpm test:coverage` is not part of the plan's Verification command; coverage-gate status unverified (noted, not a finding).

## Debt

- <none — strict mode: all findings F1–F5 are fixed in Phase R1>

## Round 2 — delta re-review of Phase R1 fixes

Fresh read-only reviewer (delta scope only: `91c5eee..000d5d1`). Verdict: **PASS**.

| Finding | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `projects: {id,title}[]` prop (`TerminalSession.tsx:26-28`), lines keyed by `project.id` (95-99), `project._id` threaded at `index.tsx:38`; duplicate-titles test asserts both lines render with no "same key" `console.error` (`TerminalSession.test.tsx:128-156`); source-pin updated, strengthened not weakened. |
| F2 | resolved | Global media block (`TerminalSession.css:58-62`) now holds only the cursor rule; `.terminal-session--reduced` auto-height rule retained (49-52); CSS pin slices the media block and asserts no viewport `height: auto` there (`TerminalSession.test.tsx:298-299`). |
| F3 | resolved | `(FR-8)` → `(NFR-1)` at `index.tsx:33`, token only. |
| F4 | resolved | All four constants value-pinned (`TerminalSession.test.tsx:63-68`): 50 / 350 / 1600 / 3500. |
| F5 | resolved | Output-line truncation rule pinned (`TerminalSession.test.tsx:289-291`) matching `TerminalSession.css:22-27`. |

New findings: none. The added animated fewer/zero `ls` tests close the AC-3 partial from Round 1. Checks: the primary independently ran the full chain at `000d5d1` (type-check/lint/format/test 379/build all exit 0 — see `verification/phase-R1.md` Primary verification); the reviewer re-ran the two touched test files green. Post-review doc sync is docs-only, so no verification layers were affected (addendum in `verification/integrated.md`).

## Doc sync

`updated` — `conductor/product-guidelines.md` interaction-pattern inventory corrected: the Typing effect row now reads "Hero heading only … (hero terminal animation lives in `TerminalSession.tsx`)". No other docs described the old terminal carousel. See implement §7.5.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS WITH FINDINGS | 0 | 0 | 2 | 3 | 0 (Phase R1 appended) |
| 2 | PASS | 0 | 0 | 0 | 0 | 5 (F1–F5 resolved in Phase R1, checkpoint `000d5d1`) |

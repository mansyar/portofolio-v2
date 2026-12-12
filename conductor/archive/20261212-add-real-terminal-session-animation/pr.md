## Summary

Replaces the hero terminal's type-pause-erase phrase carousel with a scripted, animation-only terminal session: commands type character by character at a prompt beneath the current result, committing replaces the whole screen with the command at top plus its output, and the cycle restarts after a final pause. The viewport is a fixed 9-line window with constant height, so the hero never jumps. The `ls projects` output now lists the top 5 featured project titles from the existing `api.projects.listFeatured` query; reduced-motion visitors get all three command/output pairs statically stacked with no timers, and the animated transcript is hidden from assistive tech in favor of a static screen-reader profile line. The `TypingEffect` component itself is unchanged and still drives the heading roles.

## Track

- [Spec](conductor/archive/20261212-add-real-terminal-session-animation/spec.md)
- [Plan](conductor/archive/20261212-add-real-terminal-session-animation/plan.md)
- [Verification](conductor/archive/20261212-add-real-terminal-session-animation/verification/integrated.md)
- [Review](conductor/archive/20261212-add-real-terminal-session-animation/review.md)

## What happened

| Phase | Commit | What changed | Verification |
|---|---|---|---|
| Phase 1 — Terminal session animation | `91c5eee` | New `TerminalSession` component + CSS (scripted typing/commit/hold loop, fixed viewport, reduced-motion static render, sr-only profile text); hero wiring via `useSuspenseQuery(api.projects.listFeatured)` under its own Suspense fallback; source-pin test updated from the carousel regex to the new wiring; 8 new `TerminalSession` unit tests | [phase-1.md](conductor/archive/20261212-add-real-terminal-session-animation/verification/phase-1.md) |
| Phase R1 — Review fixes | `000d5d1` | F1: `ls` lines keyed by project `_id` with a duplicate-titles/no-key-warning test. F2: viewport height reset removed from the global reduced-motion media block so the Suspense fallback keeps its height. F3: stale `(FR-8)` comment corrected to `(NFR-1)`. F4/F5: remaining timing constants and the output-truncation rule value-pinned; animated fewer/zero `ls` commit tests added | [phase-R1.md](conductor/archive/20261212-add-real-terminal-session-animation/verification/phase-R1.md) |

## Requirements

| ID | How it is satisfied | Evidence |
|---|---|---|
| FR-1 | Scripted 3-command session, ~50 ms/char typing at a prompt in a fixed viewport; commit replaces the whole screen; after `whoami` and a final blinking prompt the screen clears and the cycle repeats | `src/components/features/home/TerminalSession.tsx` (TYPE_MS/COMMIT_PAUSE_MS/HOLD_MS/FINAL_PAUSE_MS chain); `TerminalSession.test.tsx` (typing prefix, commit ordering, cycle restart via fake timers) |
| FR-2 | One line per result; the viewport is exactly 9 lines tall (`cat` pair = command + 7 `CodeBlock` lines + next typing line), no accumulation, scroll, clip, or layout shift | `CODE_BLOCK_LINES = 7`, `.terminal-session__viewport { height: calc(9 * 1.5em) }`; CSS height/truncation pins in tests |
| FR-3 | `ls projects` output = top 5 `listFeatured` titles as plain lines (fewer projects → all of them, zero → no output lines) | `TerminalSessionWithData` in `src/routes/index.tsx`; `SessionPair` slice(0, 5) keyed by project id; animated commit tests for 5/3/0 titles |
| FR-4 | `whoami` output is exactly `muhammad-ansyar` / `full-stack developer · react · convex · devops` | `WHOAMI_LINES`; committed-state test asserts both lines verbatim |
| FR-5 | Existing carousel removed: no erase/pause/loop phrasing remains in page code; `TypingEffect` component untouched (heading roles still use it) | `src/routes/index.tsx` no longer renders the terminal `TypingEffect`; `src/components/ui/typing-effect.tsx` unchanged in this branch |
| FR-6 | `prefers-reduced-motion` renders all three pairs statically at natural height with no timers or blinking cursor | `usePrefersReducedMotion` + `.terminal-session--reduced` CSS/test coverage; stubbed-matchMedia tests assert static render and empty timer queue |
| FR-7 | Animated transcript is `aria-hidden`; a visually hidden static profile line carries the same facts | `STATIC_PROFILE_TEXT` sr-only node; sr-only assertion in tests |
| NFR-1 | Suspense fallback reserves the 9-line viewport so the hero height never changes while data loads | `terminal-session__viewport` fallback in `src/routes/index.tsx`; F2 fix keeps that height under reduced motion |
| NFR-2 | Total session cycle stays under 30 s (first command at top within 10 s) | Timing constants value-pinned (50/350/1600/3500 ms) |
| NFR-3 | Animation is animation-only: no new network requests, prompt input, or persistence; timers cleaned up on unmount | No new deps; unmount timer-count test asserts zero pending timers |

## Verification

This PR's code head is `000d5d1` plus conductor state commits; checks recorded in [verification/integrated.md](conductor/archive/20261212-add-real-terminal-session-animation/verification/integrated.md):

| Check | Command | Result |
|---|---|---|
| Type check | `pnpm type-check` | pass, exit 0 |
| Lint | `pnpm lint` | pass, exit 0 (21 pre-existing warnings in untouched files; none in touched files) |
| Format check | `pnpm format:check` | pass, exit 0 |
| Unit tests | `pnpm test` | pass, exit 0 — 65 files / 379 tests (incl. new `TerminalSession` tests, updated source-pin test) |
| Build | `pnpm build` | pass, exit 0 |

## Review

- [Review](conductor/archive/20261212-add-real-terminal-session-animation/review.md) — **PASS** after 2 rounds.
- Round 1: PASS WITH FINDINGS (2 Medium, 3 Low, 0 Critical/High). `review.strict: true`, so all 5 findings went to a review-fix phase (R1) — none waived.
- Round 2 (delta re-review of R1): PASS — all 5 findings resolved with per-finding evidence; 0 new findings; 0 findings deferred.
- Post-review doc sync: `conductor/product-guidelines.md` inventory row corrected (TypingEffect is now heading-only; terminal animation lives in `TerminalSession.tsx`).

## Deviations

- PR media skipped: the capture environment (this worktree) has no `.env.local`, so the dev server SSR-500s on the Convex-backed loader and the hero cannot be recorded locally. The animation itself is covered by the fake-timer unit tests and the production build; attach a recording from a configured environment if wanted.
- `pnpm lint` reports 21 pre-existing warnings in untouched files (no errors, none introduced by this track).

## Follow-ups

None filed. (No GitHub issues created by this track.)

## Rollback

1. Revert this PR's merge commit on `main` — restores the previous carousel hero (the `TypingEffect` component was never modified).
2. Or, without reverting the merge: point the terminal block in `src/routes/index.tsx` back at the `TypingEffect` carousel and remove `TerminalSession.tsx`/`TerminalSession.css` plus their tests.
3. Re-run `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` after rollback; redeploy via Coolify as usual.

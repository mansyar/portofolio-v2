# Phase 1 Evidence — Loop engine in TypingEffect

- **Track:** 20261212-add-looping-role-rotation — Add looping role rotation to hero TypingEffect
- **Phase:** 1 — Loop engine in TypingEffect
- **Date:** 2026-12-12
- **Branch:** `feat/20261212-add-looping-role-rotation`
- **Base:** `3bb3c6ad67955d3cbf8ffd5274514dc5850a9cea`
- **Head (code):** `5a56e71e873199b7f7343c2870279867fb911684`
- **Result:** verified

## Commits

| Task | Commit | Message |
| --- | --- | --- |
| P1.T1, P1.T2, P1.T3 | `5a56e71` | `feat(ui): add looping phrases engine to TypingEffect` |

## Commands

Verification command, run exactly as written in the brief:

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test`

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | Biome checked 209 files; 21 pre-existing warnings and 1 info (schema-version notice), none in the touched files |
| static | `pnpm format:check` | 0 | Biome check passed in the same chain run |
| unit | `pnpm test` | 0 | Vitest: 64 test files passed, 328 tests passed (12 new in `typing-effect.test.tsx`) |

Targeted run during development: `pnpm vitest run src/components/ui/__tests__/typing-effect.test.tsx` — 12 passed.

## Acceptance Criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Loop progression: characters at type speed, hold `pauseMs`, erase at `eraseSpeed`, next phrase, wrap after last | `typing-effect.test.tsx` loop-mode tests with fake timers: "types characters at speed after startDelay" (empty through `startDelay`, first char at `startDelay + speed`, then one char per `speed`), "holds for pauseMs, then erases at eraseSpeed" (full phrase unchanged at `pauseMs - 1` and at the pause boundary, then one char per `eraseSpeed`), "advances to the next phrase and wraps to the first" (second phrase types after erase; after the last phrase erases, the first phrase types again), plus a defaults test pinning `pauseMs=2000` / `eraseSpeed=35` when props are omitted. Engine: `typing-effect.tsx` self-scheduling timeout chain (`scheduleType` → `scheduleHold` → `scheduleErase`), each step scheduling the next from its own callback. | verified |
| AC-2 | Single-`text` mode behavior and existing tests pass unchanged | Single-mode tests pin the existing contract: full text rendered immediately, cursor present, `data-text` equals `text`, no `typing-effect--loop` class, and CSS vars `--typing-chars`/`--typing-duration`/`--typing-delay` set from `text.length * speed` / `startDelay`; advancing fake timers 10s changes nothing. The single-mode CSS reveal path, markup, and style-var effect are unchanged in `typing-effect.tsx`/`typing-effect.css`. Full suite green (328 tests). Note: no pre-existing `typing-effect.test.tsx` existed at the phase base, so the file was created new within `Touches`; there were no existing TypingEffect tests to break. | verified |
| AC-4 | Reduced-motion test: first phrase static, no cursor, no timers advancing it | `typing-effect.test.tsx` reduced-motion tests mock `prefers-reduced-motion: reduce`: loop mode renders the first phrase in full immediately, no `.typing-cursor` element, `vi.getTimerCount()` is 0, and advancing 100s of fake time leaves the first phrase unchanged; single mode renders `text` statically with no cursor. Implementation: `usePrefersReducedMotion` (matchMedia + change listener) gates the loop effect and cursor; the existing CSS media query still applies in browsers. | verified |
| AC-5 | Longest-phrase ghost sizing so different-length phrases do not change reserved width | Test "reserves width from the longest phrase and keeps the cursor": with phrases `["Al", "Longest", "Mid"]`, the root `data-text` is `"Longest"` (the `::before` ghost source in `typing-effect.css`), the root carries `typing-effect--loop`, and the cursor is present. In single mode `data-text` remains `text` (asserted in the backward-compat tests). | verified |

FR-6 (timer hygiene, covered by P1.T1) is pinned by the "cleans up timers on unmount and restarts cleanly on remount" test: `vi.getTimerCount()` is 0 after unmount, stays 0 after advancing 10s, and a remount starts again from an empty line.

## Evidence Paths

- `conductor/tracks/20261212-add-looping-role-rotation/verification/phase-1.md` (this file)
- `src/components/ui/typing-effect.tsx`
- `src/components/ui/typing-effect.css`
- `src/components/ui/__tests__/typing-effect.test.tsx`

No binaries were produced; nothing was written under `.conductor/evidence/`.

## Deviations

- `typing-effect.test.tsx` did not exist at the phase base (the brief said to extend it); it was created new with the backward-compat, loop, and reduced-motion suites inside the Phase 1 `Touches` list.
- The `text` prop became optional (`text?: string`) so loop-only callers can pass just `phrases`; existing callers passing `text` are unchanged. A single-entry `phrases` array takes precedence over `text` and renders through the one-shot CSS reveal, matching the spec's "treated as text mode" edge case; empty `phrases` falls back to `text`.

## Notes

- Loop timing semantics: the first character appears at `startDelay + speed`; only the very first character of the first phrase waits the extra `startDelay`, so later phrases and the wrap to phrase 0 type at plain `speed`. Holding starts when the last character appears; the first erased character appears `eraseSpeed` after the pause expires.
- The loop chain schedules each next timeout from the previous callback rather than from render. An effect-per-render design was tried first and failed single large fake-timer advances (the next tick cannot be scheduled until React re-renders); the callback chain progresses correctly under both real timers and one big `advanceTimersByTime`.
- Reduced-motion detection starts as `false` and syncs from `matchMedia` in an effect, so SSR markup matches the first client render (no hydration mismatch). The loop effect's cleanup cancels the one mount-time timer scheduled before the sync lands.
- `.typing-effect--loop .typing-text` disables the CSS reveal animation in loop mode so it cannot fight the JS-sliced text; single mode keeps the original animation declarations byte-identical.
- Lint warnings (21) are pre-existing project debt (non-accessibility `warn` rules); none are in the touched files.

## Primary verification

Independent primary run after the delegate report, on the final phase tree (head `13ab6c3`):

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static+unit | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 0 | tsc clean; Biome 21 pre-existing warnings, 0 errors; format check passed; Vitest 64 files / 328 tests passed |

State guard (`phase_guard.py`) reported `ok: true`, clean working tree, no state/secret violations, `can_squash: true`. Changed files are exactly the Phase 1 `Touches` list (plus this evidence file). Deviations reviewed and accepted: the test file was created new within `Touches` (none existed at the phase base), and `text` became optional to support loop-only callers.

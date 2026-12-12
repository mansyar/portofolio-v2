## Summary

`TypingEffect` gains an opt-in looping mode (`phrases`, `pauseMs`, `eraseSpeed`): type → hold → erase → advance → wrap, with longest-phrase ghost sizing, timer cleanup, and reduced-motion stillness. The hero `h1` now rotates DevOps Engineer → Full-Stack Developer → Creative Technologist (with `aria-hidden` animation plus an sr-only full list), and the hero terminal cycles `cat me.ts` / `ls projects` / `whoami`. Single-phrase callers keep today's one-shot CSS reveal unchanged. Merging deploys to production via Coolify.

## Track

- **ID:** `20261212-add-looping-role-rotation`
- **Type:** `feature`
- **Spec:** [`conductor/archive/20261212-add-looping-role-rotation/spec.md`](conductor/archive/20261212-add-looping-role-rotation/spec.md)
- **Plan:** [`conductor/archive/20261212-add-looping-role-rotation/plan.md`](conductor/archive/20261212-add-looping-role-rotation/plan.md)
- **Review:** [`conductor/archive/20261212-add-looping-role-rotation/review.md`](conductor/archive/20261212-add-looping-role-rotation/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Loop engine in TypingEffect | `phrases` loop with hold/erase/wrap, ghost sizing, reduced motion, cleanup | verified | `d9266b0` | Test file created (none existed); `text` prop made optional for loop-only callers |
| 2: Hero and terminal wiring | Rotate hero roles and terminal commands | verified | `b44a8bd` | No deviations |
| R1: Review Fixes | Resolve review findings F1-F5 | verified | `d4b386c` | F1: hero role span got its own responsive size cascade (ghost measured to fit at 360-1440px) |

## Requirements

- [x] `FR-1` — Loop cycles through `phrases` (test: `src/components/ui/__tests__/typing-effect.test.tsx`)
- [x] `FR-2` — Hero `h1` rotates the three roles at 100ms/char
- [x] `FR-3` — Terminal cycles the three commands at its current speed
- [x] `FR-4` — Reserved width = longest phrase (loop) / `text` (single)
- [x] `FR-5` — `prefers-reduced-motion`: static first phrase/text, no timers or cursor
- [x] `FR-6` — Cleanup on unmount; remount restarts cleanly
- [x] `FR-7` — Fake-timer test coverage for the loop
- [x] `NFR-1` — No new dependencies
- [x] `AC-1`..`AC-6` — all acceptance criteria (see `verification/integrated.md`)

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261212-add-looping-role-rotation/verification/integrated.md` |
| lint | `pnpm lint` | pass (0 errors; 21 pre-existing warnings, none in touched files) | same |
| format | `pnpm format:check` | pass | same |
| test | `pnpm test` | pass (64 files / 332 tests) | same |
| build | `pnpm build` | pass (client + SSR + Nitro) | same |
| layout (F1) | CDP measure vs production preview at 360/1024/1280/1440 | pass (ghost fits column; no clip/overlap) | `verification/phase-R1.md` |

## Media

![Hero role rotation](https://github.com/user-attachments/assets/255591c9-3aa1-4e83-8340-890d8093e241)

Hero and terminal looping, captured at `dfa700e` against the production preview build (T3 preview recording, ~7s: type → hold → erase → next phrase).

## Review

- **Verdict:** `PASS`
- **Rounds:** 2
- **Fixed:** 5 findings (F1 layout overflow reclassified High on measurement, F2 loop restart on array identity, F3-F5 Low) in phase R1
- **Accepted/deferred:** 0 (strict mode; see `review.md`)

## Deviations and risks

- `typing-effect.test.tsx` did not exist at the phase base despite the plan referencing it; created within Touches (now 16 tests).
- `text` prop is now optional so loop-only callers can pass `phrases` alone; existing callers unchanged. Single-entry `phrases` uses the one-shot CSS reveal; empty `phrases` falls back to `text`.
- F1 fix: the hero role span carries its own smaller responsive font-size cascade than the name lines, so the longest-phrase ghost fits the hero column at every width (verified by CDP measurement). Visual tradeoff, measured not guessed.
- Pre-existing environment note (not introduced here): `pnpm preview` 500s without `VITE_CONVEX_URL` at build time; measurements used a dummy value inlined at build.

## Follow-ups

- none

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No migrations, feature flags, or data changes. Reverting restores the one-shot hero/terminal typing exactly.

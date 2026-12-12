# Integrated verification — Add contextual speech lines to pixel companion

Track: `20261212-add-contextual-speech-lines`
Branch: `t3/contextual-speech-lines`
Date: 2026-12-12
Checkpoint: `65df971` (`feat(home): Add contextual speech lines to pixel companion`)

## Command

```bash
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

Run in the foreground on the final tree after Phase 1 acceptance. Overall
exit code: `0`.

## Per-layer evidence

| Layer | Command | Exit code | Result | Summary |
| --- | --- | --- | --- | --- |
| Type check | `pnpm type-check` (`tsc --noEmit`) | 0 | pass | No diagnostics. |
| Lint | `pnpm lint` (`biome check .`) | 0 | pass | 209 files checked; 21 warnings and 1 info, all pre-existing outside the touched files. Touched files clean. |
| Format check | `pnpm format:check` (`biome check .`) | 0 | pass | Same Biome run as lint: no formatting errors. |
| Tests | `pnpm test` (`vitest run`) | 0 | pass | 64 test files passed, 337 tests passed. |
| Build | `pnpm build` (`vite build`) | 0 | pass | Client (3125 modules), SSR (272 modules), and Nitro server builds completed; only pre-existing warnings. |

Phase-level evidence: `verification/phase-1.md` (redundant foreground rerun
of the same chain performed independently by the primary agent before
acceptance, also exit 0).

## Acceptance criteria

| AC | Criterion | Evidence | Result |
| --- | --- | --- | --- |
| AC-1 | First activation at mocked 09:00 / 13:00 / 19:00 shows `morning, human.` / `afternoon, human.` / `evening, human.` | `PixelCompanion.test.tsx` greeting-band tests (mocked system time); full suite green | pass |
| AC-2 | Spaced activations (≥10s) cycle the six generic lines verbatim in order, then wrap | Spaced-cycle test with fake timers; greeting does not advance the generic index | pass |
| AC-3 | Rapid activations show `boop.` → `boop boop.` → capped `okay, that's enough boops.` | Escalation tests (2nd/3rd/4th/5th rapid activations pinned) | pass |
| AC-4 | After ≥10s idle the next activation leaves the escalation path (greeting if ≥4h, otherwise next generic); ≥4h gap re-greets | Idle-reset and 4h-gap tests | pass |
| AC-5 | Existing bubble/hop/reduced-motion tests pass; full verification green including build | Existing anchor tests retained (3.2s auto-hide + restart, hop-once-per-show, reduced-motion DOM hooks); chain exit 0 above | pass |

## Requirements

- FR-1..FR-5 implemented in `PixelCompanion.tsx` (pure ref-based selection,
  pinned precedence escalation > greeting > generic, `Date.now()` bookkeeping,
  existing hide timer reused). FR-6 covered by the updated test file.
- NFR-1: no new dependencies (suite uses `fireEvent` + fake timers; no
  user-event added), sprite sheet and CSS untouched.
- NFR-2: `aria-live="polite"` bubble/sr-only structure unchanged.
- NFR-3: nothing persisted; selection state lives in component refs only.

## Notes

- Two pre-existing tests were updated to the new contract: the spaced-cycle
  test now advances fake time ≥10s between clicks, and the reduced-motion
  test's second sub-second click now expects the escalation line `boop.`.
- Pre-existing Biome warnings (21) and build warnings are unchanged from the
  base branch; none are in touched files.

## Summary

The pixel companion's speech bubble gets contextual line selection: a time-of-day greeting (`morning, human.` / `afternoon, human.` / `evening, human.`) on first activation or after ≥4h idle, the existing six generic lines in order for spaced activations (≥10s apart, wrapping), and a capped rapid-click escalation (`boop.` → `boop boop.` → `okay, that's enough boops.`) when the wrapper is activated repeatedly within 10s. Precedence is escalation > greeting > generic; greetings and escalation lines never advance the generic cycle. The 3.2s hide/restart, one-hop-per-show, walk/bob CSS, reduced-motion DOM hooks, and `aria-live` region are preserved; selection is pure ref-based logic over `Date.now()` with no new dependencies, timers, or persistence. Merging deploys to production via Coolify.

## Track

- **ID:** `20261212-add-contextual-speech-lines`
- **Type:** `feature`
- **Spec:** [`conductor/archive/20261212-add-contextual-speech-lines/spec.md`](conductor/archive/20261212-add-contextual-speech-lines/spec.md)
- **Plan:** [`conductor/archive/20261212-add-contextual-speech-lines/plan.md`](conductor/archive/20261212-add-contextual-speech-lines/plan.md)
- **Review:** [`conductor/archive/20261212-add-contextual-speech-lines/review.md`](conductor/archive/20261212-add-contextual-speech-lines/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Contextual line selection and tests | Greeting bands, spaced generic cycle, capped escalation, precedence, anchor preservation | verified | `65df971` | Existing blind-cycle tests updated to the new contract; fake-timer + mocked-system-time coverage added |

## Requirements

- [x] `FR-1` — Arrival greeting by local-hour band on first activation or ≥4h idle
- [x] `FR-2` — Spaced (≥10s) activations cycle the six existing lines verbatim, in order, wrapping
- [x] `FR-3` — Rapid (<10s) streak escalates `boop.` → `boop boop.` → capped `okay, that's enough boops.`
- [x] `FR-4` — 3.2s hide/restart, hop-once-per-show, walk/bob CSS, reduced-motion hooks preserved
- [x] `FR-5` — Pure ref-based selection (`Date.now()`), no new timers or dependencies
- [x] `FR-6` — Behavioral tests with fake timers + mocked system time, scoped cleanup
- [x] `NFR-1` — No new dependencies; sprite/CSS untouched
- [x] `NFR-2` — `aria-live="polite"` region and sr-only line unchanged
- [x] `NFR-3` — No persistence; reload resets to first-activation greeting
- [x] `AC-1`..`AC-5` — all acceptance criteria (see `verification/integrated.md`)

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261212-add-contextual-speech-lines/verification/integrated.md` |
| lint | `pnpm lint` | pass (0 errors; 21 pre-existing warnings, none in touched files) | same |
| format | `pnpm format:check` | pass | same |
| test | `pnpm test` | pass (64 files / 337 tests) | same |
| build | `pnpm build` | pass (client + SSR + Nitro) | same |

## Media

Media capture was attempted for this PR (local preview recording of the greeting → escalation click sequence) but the dev server did not come up in this environment, so no recording is attached. The behavior is covered by the behavioral tests listed under Verification.

## Review

- **Verdict:** `PASS`
- **Rounds:** 1
- **Fixed:** 0 findings
- **Accepted/deferred:** 0 (see `review.md`)

## Deviations and risks

- Tests use `fireEvent` with fake timers and mocked system time rather than user-event, which is not installed; adding it would breach the no-new-dependencies constraint.

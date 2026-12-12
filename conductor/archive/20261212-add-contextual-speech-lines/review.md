# Review: Add contextual speech lines to pixel companion

- **Track:** `20261212-add-contextual-speech-lines`
- **Type:** `feature`
- **Branch:** `t3/contextual-speech-lines`
- **Range:** `c1fa97de2c9c7a73383bd69b4a279f3c077df1ba..cbde225cd936394096d394d0d36e90870f5450cd`
- **Date:** `2026-12-12T04:42:00Z`
- **Verdict:** `PASS`

## Summary

The diff (2 files, +183/−25 outside `conductor/`) implements the spec's
pinned selection algorithm exactly: arrival greetings by local hour on
first activation or ≥4h idle, verbatim spaced generic cycle, rapid-streak
escalation (`boop.` → `boop boop.` → capped) with ≥10s reset, and the
escalation > greeting > generic precedence — with the 3.2s hide/restart,
hop-once-per-show, walk/bob CSS, reduced-motion hooks, and `aria-live`
region preserved. Independent review verified precedence, hour bands,
10s/4h boundaries, verbatim strings, generic-index isolation, and the
absence of new dependencies, timers, or persistence. No findings.

## Verification

Checks reused from integrated verification at `e149f29` (zero application
or test code changed since; the only later commit is the conductor
doc-sync metadata edit). See
`conductor/tracks/20261212-add-contextual-speech-lines/verification/integrated.md`.

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `verification/integrated.md` |
| lint | `pnpm lint` | pass (0 errors; 21 pre-existing warnings, none in touched files) | `verification/integrated.md` |
| format | `pnpm format:check` | pass | `verification/integrated.md` |
| test | `pnpm test` | pass (64 files / 337 tests) | `verification/integrated.md` |
| build | `pnpm build` | pass (client + SSR + Nitro) | `verification/integrated.md` |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1 | `PixelCompanion.test.tsx` (morning/afternoon/evening anchors, ≥4h re-greeting) | covered |
| FR-2 | P1.T1 | `PixelCompanion.test.tsx` (spaced verbatim cycle + wrap; greeting does not shift index) | covered |
| FR-3 | P1.T1 | `PixelCompanion.test.tsx` (boop tiers, cap, ≥10s reset) | covered |
| FR-4 | P1.T1 | existing anchor tests (3.2s hide, restart, hop-once, reduced-motion DOM hooks) | covered |
| FR-5 | P1.T1 | diff inspection (refs + `Date.now()`, no new timers/deps) | covered |
| FR-6 | P1.T2 | `PixelCompanion.test.tsx` (fake timers + mocked system time, scoped cleanup) | covered |
| NFR-1 | P1.T1 | diff inspection (no deps; sprite/CSS untouched) | covered |
| NFR-2 | P1.T1 | unchanged `aria-live` region; anchor tests | covered |
| NFR-3 | P1.T1 | diff inspection (no persistence) | covered |
| AC-1 | P1.T1 | tests at local 09:00 / 13:00 / 19:00 | covered |
| AC-2 | P1.T1 | spaced-cycle test, verbatim + wrap | covered |
| AC-3 | P1.T1 | escalation tiers + cap test | covered |
| AC-4 | P1.T1 | ≥10s streak-exit and ≥4h re-greeting tests | covered |
| AC-5 | P1.T1/P1.T2 | full verification chain green incl. build (`verification/integrated.md`) | covered |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- <none>

### Low

- <none>

## Overrides

- <none>

## Plan compliance

Phase 1 and tasks P1.T1–P1.T2 are marked `[x]` with checkpoint `65df971`
and evidence in `verification/phase-1.md`; integrated verification is
recorded in `verification/integrated.md`. The final code diff stays within
the plan's `Touches` union (`PixelCompanion.tsx`, its test file) plus the
`verification/` evidence files. No task was dropped; no deviation was
reported by the phase executor.

## Out of scope

- <none>

## Debt

- <none>

## Doc sync

`none` — no living documentation (`README.md`, `conductor/product.md`)
describes the companion's speech-line behavior; nothing references the old
blind cycling. Recorded in `metadata.json` (`doc_sync: "none"`).

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS | 0 | 0 | 0 | 0 | 0 |

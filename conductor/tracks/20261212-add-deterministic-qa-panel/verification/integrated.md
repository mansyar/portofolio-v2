# Integrated Verification — Add deterministic Q&A panel to pixel companion

- Track: 20261212-add-deterministic-qa-panel
- Date: 2026-12-12
- Branch: `t3/add-deterministic-qa-panel`
- Head at verification: `aa0b850` (conductor state commit; code head `9e4fd13`)
- Result: **verified**

## Commands

| Layer | Command | Exit | Summary |
|---|---|---|---|
| type-check | `pnpm type-check` | 0 | clean |
| lint | `pnpm lint` | 0 | 21 pre-existing warnings in untouched files; none in touched files |
| format | `pnpm format:check` | 0 | clean |
| test | `pnpm test` | 0 | 68 test files / 497 tests passed |
| build | `pnpm build` | 0 | production build succeeded |

Full chain `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` exit 0, plus `pnpm build` exit 0, run by the primary on final HEAD. Phase evidence: `phase-1.md` (484 tests at Phase 1), `phase-2.md` (497 tests at Phase 2).

## Acceptance criteria

| ID | Criterion | Evidence | Status |
|---|---|---|---|
| AC-1 | Panel opens at mocked morning hour seeding `morning, human.` + 4 suggestion chips; input focused | `CompanionChatPanel.test.tsx`, phase-2 evidence | verified |
| AC-2 | Projects question renders ≤3 case-study chips from mocked `listFeatured` | `companion-qa.test.ts` + panel tests | verified |
| AC-3 | Named featured project returns its summary + single chip, beats generic projects intent | `companion-qa.test.ts` (tie-break priority) | verified |
| AC-4 | Unmatched text returns locked FR-5 fallback and re-shows chips | `companion-qa.test.ts`, panel tests | verified |
| AC-5 | Esc closes, focus returns to companion button; reopen resets history | `CompanionChatPanel.test.tsx`, `PixelCompanion.test.tsx` | verified |
| AC-6 | 404 lost robot bubbles, footer cameo no button/bubble, palettes by date unchanged | `PixelCompanion.test.tsx` lost/footer/palette cases unmodified | verified |
| AC-7 | Empty mocked data yields FR-6 one-liners; pending shows `thinking…` | `companion-qa.test.ts`, panel thinking-state test | verified |
| AC-8 | Full verification green incl. build; lost/footer/palette tests pass unmodified | Integrated run above (497 tests, build exit 0) | verified |

## Scope audit

Diff from phase bases touches only the plan's Touches lists (Phase 1: `companion-qa.ts` + tests; Phase 2: `CompanionChatPanel.tsx/.css`, `PixelCompanion.tsx`, both test files). `PixelCompanion.css` listed in Phase 2 Touches was intentionally unchanged (recorded deviation in phase-2 report); hero CSS timelines and lost-bubble styles byte-identical.

## Deviations / notes

- Arrival greeting single-sourced: `arrivalGreeting` exported from `PixelCompanion.tsx` and passed as seed; Phase 1's mirrored copy in `companion-qa.ts` serves the pure greeting intent. Review/fix rounds may reconcile if flagged.
- One `biome-ignore useExhaustiveDependencies` on the panel scroll effect (recorded).
- Lint: 21 pre-existing warnings in untouched files (unchanged count from base track runs).

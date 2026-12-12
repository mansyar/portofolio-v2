# Phase 1 Verification — Variant, lost and footer cameos

- Track: `20261212-add-pixel-companion-cameos` — Pixel Companion Cameos (Lost & Footer)
- Phase: 1 — Variant, lost and footer cameos (tests included)
- Date: 2026-12-12
- Branch: `feat/20261212-add-pixel-companion-cameos`
- Base commit: `5c00ce47bcd5f7d0698e1bb10d490b31a7b8936b`
- Head commit: `0719927aaf276c8fab0e404fc61d46b74c97c68d` (phase commits squashed by the primary; this evidence file is committed with the primary state commit)
- Result: **verified**

## Commits

| Commit | Summary |
| --- | --- |
| `0719927` | feat(pixel-companion): add lost and footer cameos (P1.T1–P1.T3; squashed from `f844aea`, `c1c4da0`, `71362da` by the primary — identical tree) |

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| type-check | `pnpm type-check && pnpm exec vitest run src/components/features/home/__tests__/PixelCompanion.test.tsx` (after P1.T1) | 0 | `tsc --noEmit` clean; existing hero suite 11/11 passed |
| targeted tests | `pnpm exec vitest run src/components/features/home/__tests__/PixelCompanion.test.tsx src/components/__tests__/not-found.test.tsx src/components/layout/__tests__/footer.test.tsx` (after P1.T3) | 0 | 3 files, 24/24 tests passed |
| full verification | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` | 0 | type-check clean; lint/format exit 0 (Biome: 210 files, 21 pre-existing warnings in untouched files such as `convex/blog.ts`, `ResumeDocument.tsx`, `section-skeleton.tsx`, plus a pre-existing `biome.json` schema-version info diagnostic 2.6.2 vs CLI 2.6.10 — no diagnostics in touched files); tests 65 files / 349 tests passed; build succeeded (client + SSR + Nitro, with pre-existing chunk-size and route-test-file warnings unrelated to this phase) |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | `<PixelCompanion />` with no props behaves exactly as before this track; all existing hero tests pass unmodified | Existing hero tests in `src/components/features/home/__tests__/PixelCompanion.test.tsx` pass unmodified (11/11 after P1.T1; included in the 349-test full run); new explicit-hero test pins `variant="hero"` className to exactly `pixel-companion` with the hero aria-label | verified |
| AC-2 | The 404 page shows the stationary lost robot in the card; activating it shows a contextual line — arrival greeting, lost-pool line, or escalation tier per the RM-13 precedence rules | `src/components/NotFound.tsx` renders `<PixelCompanion variant="lost" />` centered above the 404 heading in the card (AlertTriangle medallion removed); lost greeting tests at local hours 9/13/19, escalation test (`boop.` / `boop boop.` / `okay, that's enough boops.` cap, then spaced reset), and per-instance state test in `PixelCompanion.test.tsx`; `src/components/__tests__/not-found.test.tsx` lost-cameo placement test | verified |
| AC-3 | Spaced activations of the lost variant cycle the six lost lines verbatim in order, then wrap | Lost cycle test asserts the verbatim pool in order (`404: robot not found.`, `$ cd ../`, `this page never existed.`, `have you tried turning the page off and on?`, `$ ls /home`, `signal lost. try the button below.`) after the arrival greeting (greeting does not consume a pool line), then wraps to the first line | verified |
| AC-4 | The footer mini is present on pages rendering `Footer`, is decorative (`aria-hidden`), and exposes no interactive element or speech text | `src/components/layout/Footer.tsx` renders `<PixelCompanion variant="footer" />` inside `.footer__status` adjacent to the status line; `src/components/layout/__tests__/footer.test.tsx` asserts the mini is `aria-hidden="true"`, contains only the sprite with no button/bubble, and remains so after 60s of fake timers; the `PixelCompanion` footer-variant test asserts a bare non-focusable `SPAN` with no `role=button`/`img` | verified |
| AC-5 | Cameo animation is stationary (no walk translation) and follows the existing reduced-motion rules | CSS inspection of `src/components/features/home/PixelCompanion.css`: `.pixel-companion--stationary` (line 293) overrides position to relative with no walk transform/animation; the stationary sprite runs only the idle/blink timeline (`pixel-companion-idle-timeline`, line 311); the `@media (prefers-reduced-motion: reduce)` block (line 330) includes explicit stationary/button/sprite/speaking-hop overrides (lines 358–368). jsdom cannot evaluate the media query, so this is CSS-inspection evidence (same approach as the pre-existing hero reduced-motion test); the DOM hooks those rules target are pinned by the lost/footer tests | verified |
| AC-6 | Full verification green including build | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` exited 0 (see Commands table) | verified |

## Evidence paths

- `src/components/features/home/PixelCompanion.tsx` — `variant` prop (`hero` default unchanged), `LOST_SPEECH_LINES` verbatim pool, stationary lost button with aria-label `Say hello to the lost terminal robot`, RM-13 precedence (escalation > arrival greeting > generic) shared with hero, per-instance refs; footer variant dispatches before the interactive hooks to a decorative `aria-hidden` span with no state or timers.
- `src/components/features/home/PixelCompanion.css` — `.pixel-companion--stationary` / `--lost` / `--footer` rules, idle-only sprite timeline, reduced-motion cameo overrides; hero keyframes and selectors untouched.
- `src/components/NotFound.tsx` — lost cameo placement in the card.
- `src/components/layout/Footer.tsx` — footer cameo placement in `.footer__status`.
- `src/components/features/home/__tests__/PixelCompanion.test.tsx` — hero regression tests (unmodified expectations) plus explicit-hero, lost greeting/cycle/escalation/per-instance, and footer decorative tests.
- `src/components/__tests__/not-found.test.tsx` — lost cameo placement test.
- `src/components/layout/__tests__/footer.test.tsx` — new footer cameo placement/decorative tests.
- `conductor/tracks/20261212-add-pixel-companion-cameos/verification/phase-1.md` — this report.

## Deviations

- None. No files outside the Phase 1 Touches list were modified (actual paths under `src/components/features/home/` and `src/components/layout/`, including the new `src/components/layout/__tests__/footer.test.tsx` listed in the plan).

## Notes

- Task-ID mapping: the phase brief's four task labels map onto the plan's tasks as implemented — P1.T1 covers the variant prop, CSS, and lost behavior in the component (`f844aea`); P1.T2 covers the NotFound/Footer placements (`c1c4da0`); P1.T3 covers the three test files (`71362da`).
- Footer placement chosen inside the `.footer__status` cluster immediately before the status dot/text, adjacent to the status line per FR-4.
- The footer mini is scoped in tests to the companion element because `Footer` also renders the newsletter form (which has its own submit button); the mini itself exposes no interactive element.
- Pre-existing Biome warnings and the `biome.json` schema-version info diagnostic are unrelated to this phase and were left untouched.

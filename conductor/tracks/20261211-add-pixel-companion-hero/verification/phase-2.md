# Phase 2 Verification — Walk cycle, motion safety, and tests

- Track: `20261211-add-pixel-companion-hero` — Add pixel companion character to the hero
- Phase: 2 — Walk cycle, motion safety, and tests
- Date: 2026-12-11
- Branch: `t3/implement-pixel-companion-hero`
- Base commit: `0765718`
- Head commits: `b1a0579` (P2.T1 walk), `9d4e926` (P2.T2 reduced motion), `5bd51e6` (P2.T3 tests), plus the docs commit carrying this evidence file (see the phase JSON report)

## Result

verified

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| targeted test | `pnpm vitest run src/components/features/home/__tests__/PixelCompanion.test.tsx` | 0 | 1 file / 5 tests passed (run before the full suite to validate the new tests) |
| full verification | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` | 0 | tsc clean; Biome lint 0 errors (21 pre-existing warnings elsewhere in repo, unchanged); format check clean; vitest 63 files / 315 tests passed (310 Phase 1 baseline + 5 new `PixelCompanion` tests); `vite build` succeeded (client + SSR + Nitro, pre-existing chunk/route-file warnings only) |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-3 (full) | Activation cycles speech lines and updates `aria-live` text; idle/walk animation hooks present | `PixelCompanion.test.tsx`: button named `Say hello to the terminal robot` containing the `aria-hidden` sprite span; all six lines asserted in order via `fireEvent.click` (first `hello, world.`, advancing through the cycle, wrapping to the first line after the last), bubble is the `aria-live="polite"` element, `data-state="speaking"` asserted after activation, and auto-hide back to `data-state="idle"` at 3200ms asserted with fake timers; hooks `pixel-companion` / `pixel-companion__sprite` / `pixel-companion__bubble` asserted present. Idle/walk themselves are CSS keyframe timelines (jsdom cannot assert animation playback), pinned by class hooks + CSS inspection below | verified |
| AC-4 (full) | Reduced-motion: CSS media query disables bob/walk (static frame); speech activation still works | `@media (prefers-reduced-motion: reduce)` in `PixelCompanion.css` now sets `animation: none` on `.pixel-companion` (walk-position track), on `.pixel-companion__sprite` (frame timeline + bob, `background-position: 0 0` = static idle-1, `transform: none`), and `transition: none` on the bubble. No JS `matchMedia` hook exists in the component, so the media-query behavior was verified by CSS inspection (jsdom cannot evaluate the query); the component test pins the DOM hooks the block targets and asserts speech activation still cycles the bubble with no motion involved | verified |
| AC-5 | Full verification passes incl. `pnpm build` | Command table above: exit 0 for the chained command; vitest 315/315; build succeeded | verified |
| AC-6 (full closure) | Provenance: px version, export command, recipe location | See Provenance section below (points at Phase 1 evidence); sheet not regenerated in Phase 2 | verified |

## Design notes

- **Walk timeline (10s shared CSS timeline, no JS timers, no new libraries):** two tracks run the same 10s `steps(1, end) infinite` timeline — `pixel-companion-walk-position` on the button (transform) and `pixel-companion-timeline` on the sprite (background-position). Segments: rest 0–4s (idle-1 with brief idle-2 blinks at 1.0–1.2s and 2.8–3.0s), walk out 4–6s, rest 6–7s (blink at 6.5–6.7s), walk back 7–9s, rest 9–10s (blink at 9.4–9.6s). 6s of each 10s cycle is rest, so the walk reads as periodic with pauses.
- **Walk frames and displacement:** during each walk the sprite steps walk-1..walk-4 (`-96px`, `-144px`, `-192px`, `-240px` at display scale) twice, 0.25s per frame, while the button steps 6px at a time for a maximum displacement of 48px left along the terminal's top edge (`translateY(-100%) translateX(-48px)`), then rests and walks back. Front-facing frames mean no flip logic on the return leg. Every position keyframe combines `translateY(-100%)` with the `translateX` offset, preserving the Phase 1 on-edge placement.
- **Blink/bob coexistence:** blink is folded into the single background-position timeline (idle-2 appears only during rest segments), preserving the Phase 1 blink feel without a second background-position animation. The Phase 1 1.2s stepped bob (sprite `transform: translateY(-3px)`) runs independently of the frame track on the sprite element, so it continues through walks without conflicting with the button's transform track. Speech behavior is untouched: the walk timeline animates only CSS properties on the button/sprite and never interacts with the bubble or its 3200ms auto-hide timer.
- **Reduced motion:** the existing guard was extended with `.pixel-companion { animation: none; }` so the walk-position track is also disabled; with animations off the button falls back to its base `transform: translateY(-100%)` and the sprite to `background-position: 0 0` (static idle-1 frame). Speech activation involves no motion and still works (tested).
- **Below-`lg` absence:** inherited unchanged — `PixelCompanion` sits inside the existing `hidden lg:block` terminal column in `src/routes/index.tsx` (line 75, sibling of `TerminalWindow` outside its `overflow-hidden`), inspected in this phase; no Phase 2 change touches that file. Below `lg` the column (and therefore the companion) renders nothing and reserves no space.
- **No horizontal overflow:** displacement is at most 48px to the left from the rest position (`right: 3rem` on the terminal edge), i.e. toward the terminal's interior, never past its right edge; the bubble is absolutely positioned inside the button (`right: 0`) and moves with it, staying over the terminal. The companion reserves no flow space (absolutely positioned), so there is no layout shift.

## Provenance (AC-6 closure)

- The sprite sheet was **not regenerated in Phase 2**; `public/companion-sheet.png` and its walk frames are the Phase 1 asset, used as-is.
- px version: px checkout `D:\Projects\px`, git HEAD `44021dbf116477766fcdc4abf58e3ed644321153` (see `verification/phase-1.md`).
- CLI entrypoint: `node D:\Projects\px\dist\cli.js <command>` (node `v24.22.2`).
- Export command: `node D:\Projects\px\dist\cli.js render --file .conductor/evidence/companion/companion.px.json --out .conductor/evidence/companion/companion.png --export`, then the produced `companion.sheet.png` copied to `public/companion-sheet.png`.
- Recipe location: `.conductor/evidence/companion/companion.px.json` (gitignored; full JSON reproduced in the Appendix of `verification/phase-1.md`). No fallback script was used (FR-7 not invoked).
- Sheet geometry (stable, reused by Phase 2): single row, 6 frames of 16×20 source px; index 0 `idle-1` x=0, 1 `idle-2` x=16, 2 `walk-1` x=32, 3 `walk-2` x=48, 4 `walk-3` x=64, 5 `walk-4` x=80. Display 48×60px (3×), `background-size: 288px 60px`; walk frames at background-position `-96px`, `-144px`, `-192px`, `-240px`.

## Evidence paths

- `src/components/features/home/PixelCompanion.tsx` (doc comment updated for the walk timeline; speech logic untouched)
- `src/components/features/home/PixelCompanion.css` (walk-position + sprite timelines, blink folded into the timeline, reduced-motion guard extended)
- `src/components/features/home/__tests__/PixelCompanion.test.tsx` (5 tests: accessible name/sprite, animation hooks, speech cycling + wrap, fake-timer auto-hide, reduced-motion DOM hooks + speech)
- `public/companion-sheet.png` (Phase 1 asset, unchanged)
- `conductor/tracks/20261211-add-pixel-companion-hero/verification/phase-1.md` (px provenance + full recipe)

## Deviations

None. No files outside the Phase 2 `Touches` list were changed; the sheet was not regenerated; the FR-7 fallback was not used.

# Phase 2 Evidence — Reduced motion and test coverage

- **Track:** 20261212-add-wrapper-hop-reaction — Add wrapper hop reaction to pixel companion
- **Phase:** 2 — Reduced motion and coverage
- **Date:** 2026-12-12
- **Branch:** `t3/add-wrapper-hop-reaction`
- **Base:** `3867d30717c79d927d78a424abdb7a303e654dc4`
- **Head (code):** `b0e5cfa3dfd9bd3ed106081879d2c0672e69ac86`
- **Result:** verified

## Commits

| Task | Commit | Message |
| --- | --- | --- |
| P2.T1 | `41c81cf` | `feat(companion): disable wrapper hop under reduced motion` |
| P2.T2 | `b0e5cfa` | `test(companion): pin wrapper hop and reduced-motion speech hooks` |

## Commands

Verification command, run exactly as written in the brief:

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | Biome checked 208 files; 21 pre-existing warnings and 1 info (schema-version notice), none in the touched files |
| static | `pnpm format:check` | 0 | Biome check passed in the same chain run |
| unit | `pnpm test` | 0 | Vitest: 63 test files passed, 316 tests passed (315 at the Phase 1 gate + 1 new wrapper-structure test in this phase) |
| build | `pnpm build` | 0 | Vite production build succeeded for client, SSR, and Nitro environments (`✓ built`) |

## Acceptance Criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-4 | Under `prefers-reduced-motion: reduce` the hop is disabled along with bob/walk; static frame and speech activation still work | `PixelCompanion.css` lines 289-312: the existing `@media (prefers-reduced-motion: reduce)` block disables the button walk (`animation: none` on `.pixel-companion`, lines 293-295), the sprite timeline/bob (`animation: none`, static idle-1 `background-position: 0 0` and `transform: none`, lines 297-301), and now the wrapper hop (lines 305-307: `.pixel-companion[data-state="speaking"] .pixel-companion__wrapper { animation: none; }` — the exact selector of the hop rule at lines 227-228, so the override wins on specificity and source order). The block sets no `display`/visibility/`pointer-events`, so the button stays rendered and activatable. Speech under reduced motion is pinned by the DOM-hook test `keeps speech activation working through the reduced-motion DOM hooks` (`PixelCompanion.test.tsx` line 122), extended in this phase to assert the wrapper/sprite/bubble identity and two activations cycling lines while `data-state="speaking"` (lines 128-149). jsdom cannot evaluate the media query, so the CSS itself is the motion evidence, per FR-5/the test comment at lines 114-121. | verified |
| AC-5 | Full gate including build passes | The exact brief command above exited 0 end to end: type-check clean, lint/format clean apart from the 21 pre-existing warnings, 316 tests passed, and the production build completed. | verified |
| AC-1 (test pin) | Wrapper element contains both sprite and bubble | New test at `PixelCompanion.test.tsx` line 30 (`wraps the bubble and sprite in the single wrapper the hop animates`): asserts a non-null `.pixel-companion__wrapper` whose parent is the button, containing both `.pixel-companion__bubble` and `.pixel-companion__sprite`, bubble first / sprite last (lines 36-44). | verified |
| AC-2 (test pin) | Speaking-state hop hook structure | The cycling test (lines 60-90) now captures the wrapper (line 68) and asserts on every activation that `data-state="speaking"` is on the button while the wrapper stays a direct child of that button containing the bubble (lines 79-84) — the exact descendant structure the selector `.pixel-companion[data-state="speaking"] .pixel-companion__wrapper` requires. Repeated clicks keep `speaking` while lines cycle, pinning that the hop is not restarted by a state toggle. | verified |

## CSS Grep Evidence (AC-4)

Tool: native grep over `src/components/features/home/PixelCompanion.css` for `prefers-reduced-motion|pixel-companion__wrapper|pixel-companion-hop`:

```text
Line 42: .pixel-companion__wrapper {
Line 227: .pixel-companion[data-state="speaking"] .pixel-companion__wrapper {
Line 228:   animation: pixel-companion-hop 320ms steps(1, end) 1;
Line 231: @keyframes pixel-companion-hop {
Line 289: @media (prefers-reduced-motion: reduce) {
Line 305: .pixel-companion[data-state="speaking"] .pixel-companion__wrapper {
```

Reduced-motion block (`PixelCompanion.css` lines 289-312):

```css
@media (prefers-reduced-motion: reduce) {
  /* Static idle-1 frame: no walk translation, blink, bob, or hop. The button
     falls back to its base transform (translateY(-100%)) so it still stands
     on the terminal's top edge; speech activation is untouched. */
  .pixel-companion {
    animation: none;
  }

  .pixel-companion__sprite {
    animation: none;
    background-position: 0 0;
    transform: none;
  }

  /* Same selector as the hop rule above, so this wins on specificity
     as well as order: the speaking hop is disabled, not just bob/walk. */
  .pixel-companion[data-state="speaking"] .pixel-companion__wrapper {
    animation: none;
  }

  .pixel-companion__bubble {
    transition: none;
  }
}
```

## Diff Evidence

- P2.T1 (`41c81cf`): `PixelCompanion.css` only — the wrapper override rule inside the existing reduced-motion block plus the comment wording ("or hop"). No changes to the walk, bob, timeline, hop keyframes, sprite, or bubble rules.
- P2.T2 (`b0e5cfa`): `PixelCompanion.test.tsx` only — one new wrapper-structure test, wrapper assertions in the speech-cycling test, and the extended reduced-motion DOM-hook test (wrapper identity + second activation/`$ whoami` cycle). No component (`PixelCompanion.tsx`) changes in this phase.

## Evidence Paths

- `conductor/tracks/20261212-add-wrapper-hop-reaction/verification/phase-2.md` (this file)
- `src/components/features/home/PixelCompanion.css`
- `src/components/features/home/__tests__/PixelCompanion.test.tsx`

No binaries were produced; nothing was written under `.conductor/evidence/`.

## Deviations

None. All changes stayed within the Phase 2 `Touches` list.

## Notes

- The reduced-motion override reuses the hop rule's exact selector rather than a bare `.pixel-companion__wrapper` rule: equal specificity plus later source order guarantees `animation: none` wins whenever both the media query and the speaking state match, and the in-CSS comment records why.
- Lint warnings (21) are pre-existing project debt (non-accessibility `warn` rules, e.g. array-index keys and non-null assertions outside this track); none are in `PixelCompanion.css` or `PixelCompanion.test.tsx`.
- Build output notes only pre-existing warnings (route-file naming for test files, chunk size, one ineffective dynamic import); the build exited 0.

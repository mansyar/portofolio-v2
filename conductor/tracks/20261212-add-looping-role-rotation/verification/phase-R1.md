# Phase R1 Evidence — Review fixes F1–F5

- **Track:** 20261212-add-looping-role-rotation — Add looping role rotation to hero TypingEffect
- **Phase:** R1 — Review Fixes (round 1)
- **Date:** 2026-12-12
- **Branch:** `feat/20261212-add-looping-role-rotation`
- **Base:** `ef2f90f`
- **Head (code):** `2f07a5cf1f6e1870342f34b1da919c4d0abe8cca`
- **Result:** verified

## Commits

| Task | Finding | Commit | Message |
| --- | --- | --- | --- |
| R1.T1 | F1 (High) | `feec98f` | `fix(hero): size role rotation to fit its column (F1)` |
| R1.T2 | F2 (Medium) | `4541382` | `fix(typing-effect): stabilize loop by phrases content (F2)` |
| R1.T3 | F4 (Low) | `22e8d9e` | `fix(typing-effect): read reduced motion via useSyncExternalStore (F4)` |
| R1.T4 | F5 (Low) | `b03d2e9` | `fix(hero): hide terminal loop from assistive technology (F5)` |
| R1.T5 | F3 (Low) | `2f07a5c` | `test(typing-effect): scope route wiring assertions structurally (F3)` |

## Findings

| ID | Severity | Fix |
| --- | --- | --- |
| F1 | High | Orange role span in `src/routes/index.tsx` gains the responsive cascade `text-2xl md:text-5xl lg:text-[2.625rem] xl:text-[3.5rem]` (augmenting `text-(--color-ubuntu-orange)`); phrases, h1 name sizes, and grid unchanged. The `TypingEffect` inherits the size and the ghost box scales with it. Layout re-measurement via CDP is the primary's step after these commits (jsdom cannot measure layout). |
| F2 | Medium | Loop effect in `src/components/ui/typing-effect.tsx` depends on phrases content (`JSON.stringify` key) instead of array identity, and reads the latest phrases through a ref, so a parent re-render passing a fresh array with identical contents no longer restarts the cycle. Regression test renders mid-cycle, rerenders with a fresh identical array, advances fake timers, and asserts progression continues (`"ab"`) rather than resetting. Pre-fix, the same test failed with `''` (restart), reproducing F2. |
| F4 | Low | `usePrefersReducedMotion` reimplemented with `useSyncExternalStore` over `matchMedia` (`getServerSnapshot` returns `false`); the inaccurate post-mount comment is corrected. Existing reduced-motion tests keep passing under the jsdom `matchMedia` mock. |
| F5 | Low | Terminal `TypingEffect` in `src/routes/index.tsx` wrapped in `<span aria-hidden="true">…</span>`, matching the hero treatment; covered by the R1.T5 structural assertion. |
| F3 | Low | Route wiring test in `typing-effect.test.tsx` replaces file-global substring assertions with structurally scoped regexes: aria-hidden span wrapping the hero `TypingEffect` (exact phrases, speed 100, startDelay 200), sr-only span inside the h1 carrying the full role list, and the terminal aria-hidden span (exact commands, speed 50). |

## Commands

Verification command from the brief, with `VITE_CONVEX_URL` set for safety (`$env:VITE_CONVEX_URL="http://localhost:3210"` in PowerShell):

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`

Run on the code head `2f07a5c` (this evidence commit adds only this file):

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | Biome: 0 errors, 21 pre-existing warnings (none in touched files), 1 info (biome.json schema-version notice) |
| static | `pnpm format:check` | 0 | Biome check passed in the same chain run |
| unit | `pnpm test` | 0 | Vitest: 64 test files passed, 332 tests passed (331 baseline + 1 new F2 rerender regression test; 16 in `typing-effect.test.tsx`) |
| build | `pnpm build` | 0 | Vite client, SSR, and Nitro production builds completed (`built in 9.28s`; only pre-existing chunk-size / dynamic-import / route-file warnings) |

Environment note: the first chained build attempt failed with `EBUSY: resource busy or locked, rmdir '.output'` (`nitro:prepare`) because a stale `vite preview --port 4173` process (plus its `.output` servers, PIDs 1784/18004/37716) from the earlier layout measurement still held `.output`. Those processes were stopped and `pnpm build` was re-run alone with exit 0. No code change was involved. The full chain is re-run on the final tree (including this evidence commit) after this file is committed.

Targeted runs during development: `pnpm test src/components/ui/__tests__/typing-effect.test.tsx` — 15 passed before R1.T2's new test, 16 passed after each of R1.T2–R1.T5. Touched files were formatted with `pnpm exec biome check --write` before each commit.

## Evidence Paths

- `conductor/tracks/20261212-add-looping-role-rotation/verification/phase-R1.md` (this file)
- `src/routes/index.tsx`
- `src/components/ui/typing-effect.tsx`
- `src/components/ui/__tests__/typing-effect.test.tsx`

No binaries were produced. Build output under `.output/` is gitignored.

## Deviations

None. `typing-effect.css` was not touched. Only files within the brief's `Touches` list were changed. No new dependencies.

## Notes

- The F2 fix carries one justified `// biome-ignore lint/correctness/useExhaustiveDependencies` above the loop effect: the effect reads phrases through the ref, so Biome considers the content-key dependency unnecessary, but the key is exactly what prevents restarts on identity-only rerenders. Genuine false positive per project convention.
- F1's cascade is the brief's starting point verbatim; the primary's CDP re-measurement after these commits is the layout proof.
- Lint warnings (21) are pre-existing project debt; none are in the touched files.

## Primary verification

- **Date:** 2026-12-12
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` (with `$env:VITE_CONVEX_URL="http://localhost:3210"`) — **passed, exit 0**: tsc clean; Biome 0 errors, 21 pre-existing warnings, none in touched files; Vitest 64 files / 332 tests passed; production build (client + SSR + Nitro) completed.
- **F1 CDP layout re-measurement** (headless Chrome, `Emulation.setDeviceMetricsOverride`, production preview of the same build): ghost box fits its column at every width — 360px: ghostW 244, clips 0 (overflowVsSection -68); 1024px: ghostW 422 vs 467px column (overflowVsH1 -6, terminal overlap -38); 1280px: ghostW 576 vs 595px column (-19, overlap -51); 1440px: ghostW 576 vs 600px column (-24, overlap -56). Before R1 the same measurement showed +82px clip at 360px and +152..364px column overflow with terminal overlap at `lg` widths. **F1 resolved.**
- **State guard:** `phase_guard.py --phase R1` — `ok: true`, `can_squash: true`, no outside-Touches files, no secret/state violations.

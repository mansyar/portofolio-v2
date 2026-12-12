# Phase 2 Evidence — Hero and terminal wiring

- **Track:** 20261212-add-looping-role-rotation — Add looping role rotation to hero TypingEffect
- **Phase:** 2 — Hero and terminal wiring
- **Date:** 2026-12-12
- **Branch:** `feat/20261212-add-looping-role-rotation`
- **Base:** `feaf4d1b5bb5ca972fe41634a7f1e9bb58fe88a0`
- **Head (code):** `fc6ea6e1e311aeaf5c84e3d8038720f2f22224ba`
- **Result:** verified

## Commits

| Task | Commit | Message |
| --- | --- | --- |
| P2.T1 | `7316503` | `feat(ui): rotate hero roles and cycle terminal commands` |
| P2.T2 | `fc6ea6e` | `test(ui): cover hero and terminal looping wiring` |

## Commands

Verification command, run exactly as written in the brief, synchronously in the foreground on the committed Phase 2 tree (`7316503` + `fc6ea6e`):

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | Biome checked 209 files; 21 pre-existing warnings and 1 info (schema-version notice), none in the touched files |
| static | `pnpm format:check` | 0 | Biome check passed in the same chain run |
| unit | `pnpm test` | 0 | Vitest: 64 test files passed, 331 tests passed (3 new wiring tests in `typing-effect.test.tsx`; 328 from Phase 1 plus these 3) |
| build | `pnpm build` | 0 | Vite client, SSR, and Nitro production builds completed (`built in 6.38s` client; only pre-existing chunk-size / dynamic-import / route-file warnings) |

Targeted run during development: `pnpm exec vitest run src/components/ui/__tests__/typing-effect.test.tsx` — 15 passed (12 Phase 1 + 3 new). Touched files were formatted with `pnpm exec biome check --write` on the two Phase 2 code/test files before committing.

## Acceptance Criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-2 | Hero wiring: the h1 role cycles `DevOps Engineer` → `Full-Stack Developer` → `Creative Technologist` → loop, at the current 100ms/char typing speed; the animated span is `aria-hidden="true"` and an `sr-only` span inside the h1 carries the full role list | `src/routes/index.tsx` passes `phrases={["DevOps Engineer", "Full-Stack Developer", "Creative Technologist"]}` with `speed={100}` and `startDelay={200}` (both preserved from the previous single-`text` wiring) to `TypingEffect`, wrapped in `<span aria-hidden="true">`, followed inside the h1 by `<span className="sr-only">DevOps Engineer, Full-Stack Developer, Creative Technologist</span>`. Behavioral test "cycles the hero roles in order and wraps, reserving the longest role" renders with the exact hero props: first char still appears at `startDelay + speed` (empty at 299ms, `D` at 300ms), all three roles appear in order and the first role repeats after the last (wrap), and the ghost `data-text` is the longest role (`Creative Technologist`). | verified |
| FR-3 | Terminal wiring: the hero terminal's typed line cycles `cat me.ts` → `ls projects` → `whoami` using the loop props (faster type speed as today); the static `CodeBlock` below the typed line is unchanged | `src/routes/index.tsx` passes `phrases={["cat me.ts", "ls projects", "whoami"]}` with `speed={50}` (the previous typed-line speed) to the terminal `TypingEffect`; the `CodeBlock` (`interface Developer { ... }`) is untouched. Behavioral test "cycles the terminal commands in order and wraps, reserving the longest command" renders with the exact terminal props: the three commands appear in order and the first repeats on wrap, and the ghost `data-text` is the longest command (`ls projects`). | verified |
| FR-7 | Tests: fake-timer unit tests for progression, single-mode backward compatibility, reduced-motion static rendering, and hero/terminal wiring including the sr-only role list | Phase 1 suites (progression/pause/erase/wrap/defaults, single-mode compatibility, reduced-motion static/no-cursor/no-timers) remain green unchanged. Phase 2 adds a `hero and terminal wiring` describe in `typing-effect.test.tsx`: a route-source test pinning the hero phrases at `speed={100}`/`startDelay={200}` with `aria-hidden="true"` and the `sr-only` full role list, the terminal phrases at `speed={50}`, and the unchanged static `CodeBlock` (`interface Developer {`, `role: "Full Stack Developer";`); plus fake-timer behavioral tests for hero role cycling/wrap and terminal command cycling/wrap. Full suite: 331 tests passed. | verified |
| AC-3 | Hero renders the rotating roles with an `sr-only` full list; terminal cycles the three commands (route/component tests) | Same evidence as FR-2/FR-3: route-source assertions for the `aria-hidden` animated span, the `sr-only` span carrying `DevOps Engineer, Full-Stack Developer, Creative Technologist`, and both phrase arrays/speeds in `src/routes/index.tsx`; behavioral cycling-to-wrap tests for both phrase sets at their route speeds. | verified |
| AC-6 | Full verification passes (`pnpm test` including new tests; `pnpm build` at the final phase) | Exact brief command `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` exited 0 in one foreground chain run: tsc clean, Biome 0 errors (21 pre-existing warnings, none in touched files), format check passed, Vitest 64 files / 331 tests passed, and the production build (client + SSR + Nitro) completed. | verified |

## Evidence Paths

- `conductor/tracks/20261212-add-looping-role-rotation/verification/phase-2.md` (this file)
- `src/routes/index.tsx`
- `src/components/ui/__tests__/typing-effect.test.tsx`

No binaries were produced; nothing was written under `.conductor/evidence/`. Build output under `.output/` is gitignored and the working tree was clean after the verification run.

## Deviations

None. The Phase 1 `TypingEffect` engine (`typing-effect.tsx`/`typing-effect.css`) was not modified; the animated span is hidden from assistive technology by an `aria-hidden="true"` wrapper span in the route, as the brief's wiring allowed. Only files within the Phase 2 `Touches` list were changed (`src/routes/index.tsx`, `src/components/ui/__tests__/typing-effect.test.tsx`, and this evidence file).

## Notes

- The `sr-only` span sits inside the orange h1 span after the `aria-hidden` animated span, so the accessible heading reads the name followed by `&` and the complete role list, while sighted users see the rotating text in the longest-role-sized ghost box — no layout space is added by the visually hidden span.
- The route-source wiring test lives in `typing-effect.test.tsx` (the only test file in the Phase 2 `Touches` list); it reads `src/routes/index.tsx` following the existing source-assertion convention in `src/routes/__tests__/`. The behavioral cycling tests use the exact props passed by the route, so the two halves pin each other.
- Loop pacing uses the Phase 1 defaults (`pauseMs` 2000, `eraseSpeed` 35) at both call sites; neither the brief nor the spec asked for per-site pacing overrides.
- Lint warnings (21) are pre-existing project debt; none are in the touched files.

## Primary verification

Independent primary run after the delegate report, on the final phase tree (head `871cd26`):

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static+unit+build | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` | 0 | tsc clean; Biome 21 pre-existing warnings, 0 errors; format check passed; Vitest 64 files / 331 tests passed (15 in `typing-effect.test.tsx`); Vite client, SSR, and Nitro production builds completed |

State guard (`phase_guard.py`) reported `ok: true`, clean working tree, no state/secret violations, no files outside `Touches`, `can_squash: true`. No deviations reported; the Phase 1 engine was not modified.

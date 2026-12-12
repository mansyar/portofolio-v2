# Phase 1 Evidence — Wrapper restructure and hop animation

- **Track:** 20261212-add-wrapper-hop-reaction — Add wrapper hop reaction to pixel companion
- **Phase:** 1 — Wrapper restructure and hop animation
- **Date:** 2026-12-12
- **Branch:** `t3/add-wrapper-hop-reaction`
- **Base:** `70f428d1ac27597f093b78fbdd3a9f3e1a787650`
- **Head (code):** `d17245ff5b4aad7b97a17b5334e91f9b31ce709a`
- **Result:** verified

## Commits

| Task | Commit | Message |
| --- | --- | --- |
| P1.T1 | `e80589b` | `feat(companion): wrap sprite and bubble in shared wrapper` |
| P1.T2 | `d17245f` | `feat(companion): add synchronized wrapper hop on speaking` |

## Commands

Verification command, run exactly as written in the brief:

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test`

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | Biome checked 208 files; 21 pre-existing warnings and 1 info (schema-version notice), none in the touched files |
| static | `pnpm format:check` | 0 | Biome check passed in the same chain run |
| unit | `pnpm test` | 0 | Vitest: 63 test files passed, 315 tests passed |

Note: in this fresh worktree pnpm first restored the locked dependency set from the store (`Lockfile is up to date`); no lockfile or dependency changes resulted, and the tree was clean apart from the task commits before verification.

## Acceptance Criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Wrapper element exists and contains both sprite and bubble; resting geometry unchanged | `PixelCompanion.tsx` lines 66-72: `<span className="pixel-companion__wrapper">` inside the button wraps `pixel-companion__bubble` (line 67) and `pixel-companion__sprite` (line 70). `PixelCompanion.css` line 42: `.pixel-companion__wrapper { position: relative; display: block; width: 48px; height: 60px; }` — no padding, same 48x60 footprint as the button content box / sprite, so the bubble rule (`position: absolute; bottom: calc(100% + 8px); right: 0`) is byte-unchanged and now anchors to the wrapper (nearest positioned ancestor) at identical resting geometry. Component-test pin for this structure is scheduled in Phase 2 (P2.T2) per `plan.md`; existing companion tests passed in the full suite. | verified (structure; test pin lands in Phase 2) |
| AC-2 | Hop keyframes ~6px double-bounce, ~320ms, iteration 1, gated on `[data-state="speaking"]` on the wrapper | `PixelCompanion.css` line 227-228: `.pixel-companion[data-state="speaking"] .pixel-companion__wrapper { animation: pixel-companion-hop 320ms steps(1, end) 1; }`. Lines 231-248: `@keyframes pixel-companion-hop` with `translateY(-6px)` peaks at 25% and 75% and `translateY(0)` at 0%, 50%, 100% (stepped double-bounce). The hop lives on the wrapper transform only, so bubble + tail translate with the sprite. | verified |
| AC-3 | Button walk-position and sprite bob/timeline rules unchanged; only wrapper addition + hop rules + bubble anchor retarget | `git diff --stat 70f428d..d17245f`: 2 files, 45 insertions, 3 deletions. The CSS diff is pure insertion (38 insertions, 0 deletions): new `.pixel-companion__wrapper` rule, new speaking hop selector, new `@keyframes pixel-companion-hop`. No lines changed in `.pixel-companion` (walk-position animation), `.pixel-companion__sprite` (timeline + bob animations), `@keyframes pixel-companion-walk-position`, `@keyframes pixel-companion-timeline`, `@keyframes pixel-companion-bob`, or `.pixel-companion__bubble`. TSX deletions are only the re-indented closing tags for the new wrapper span. | verified |

## CSS Grep Evidence (AC-2)

Tool: native grep over `src/components/features/home/PixelCompanion.css` for `pixel-companion-hop|pixel-companion__wrapper|320ms|steps(1, end) 1`:

```text
Line 42: .pixel-companion__wrapper {
Line 227: .pixel-companion[data-state="speaking"] .pixel-companion__wrapper {
Line 228:   animation: pixel-companion-hop 320ms steps(1, end) 1;
Line 231: @keyframes pixel-companion-hop {
```

Hop keyframes (`PixelCompanion.css` lines 231-248):

```css
@keyframes pixel-companion-hop {
  0% {
    transform: translateY(0);
  }
  25% {
    transform: translateY(-6px);
  }
  50% {
    transform: translateY(0);
  }
  75% {
    transform: translateY(-6px);
  }
  100% {
    transform: translateY(0);
  }
}
```

## Diff Evidence (AC-3)

`git diff 70f428d1ac27597f093b78fbdd3a9f3e1a787650..HEAD` over the two touched source files shows:

- CSS: two insertion-only hunks — the wrapper rule after `.pixel-companion:focus-visible`, and the hop selector + keyframes after `@keyframes pixel-companion-bob`. Walk-position, sprite timeline, bob, and bubble rules appear nowhere in the diff.
- TSX: JSDoc addition explaining the shared wrapper, and the bubble/sprite spans re-indented inside the new wrapper span. Button props, state handling, speech lines, and timers untouched.

## Evidence Paths

- `conductor/tracks/20261212-add-wrapper-hop-reaction/verification/phase-1.md` (this file)
- `src/components/features/home/PixelCompanion.tsx`
- `src/components/features/home/PixelCompanion.css`

No binaries were produced; nothing was written under `.conductor/evidence/`.

## Deviations

None. All changes stayed within the Phase 1 `Touches` list.

## Notes

- Reduced-motion handling was intentionally left untouched: it is owned by Phase 2 (P2.T1, FR-5/AC-4) per `plan.md`, so the `@media (prefers-reduced-motion: reduce)` block is unchanged in this phase.
- The bubble anchor retarget needed no edit to `.pixel-companion__bubble`: giving the wrapper `position: relative` makes it the bubble's nearest positioned ancestor, preserving the `bottom: calc(100% + 8px)` geometry against the identical 48x60 box.
- Hop composition: button transform (walk) / wrapper transform (hop) / sprite transform (bob) are nested elements, so all three timelines compose without overriding each other (FR-3).
- Lint warnings (21) are pre-existing project debt recorded in the tech stack (non-accessibility `warn` rules); none are in `PixelCompanion.tsx`/`PixelCompanion.css`.

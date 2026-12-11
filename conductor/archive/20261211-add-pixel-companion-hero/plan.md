# Add pixel companion character to the hero — Implementation Plan

> **Branch:** `t3/implement-pixel-companion-hero`
> **Base:** `main` @ `33b60446e2d42d540c9e8a9b308aa8f28fcdaa3f`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Sprite production and companion component

- **Goal:** px-authored robot sprite sheet committed as a public asset, and
  the `PixelCompanion` component (idle + speech reactions) wired into the
  hero terminal column.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, FR-5, AC-1, AC-2, AC-3 (partial)
- **Touches:** `public/companion-sheet.png`, `src/components/features/home/PixelCompanion.tsx`,
  `src/components/features/home/PixelCompanion.css`, `src/routes/index.tsx`,
  `conductor/tracks/20261211-add-pixel-companion-hero/verification/`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Author and export the sprite sheet** — covers: FR-1 — author the robot recipe (idle ×2, walk ×4 frames, transparent background) with the px CLI from `D:\Projects\px`, export the single-row sheet to `public/companion-sheet.png`, run px verification on the recipe, and record recipe + px version + export command in phase-1 evidence (fallback per FR-7 only if px is unavailable, with the deviation recorded)
- [x] **P1.T2: Companion component and hero wiring** — covers: FR-2, FR-3, FR-5 — build `PixelCompanion` (button semantics, focus ring, `aria-live` speech bubble cycling ~6 terminal-robot lines on activation, auto-hide) with stepped idle-bob sprite animation in `PixelCompanion.css`, and place it on the hero terminal window's top edge inside the existing relative wrapper in `src/routes/index.tsx` (outside `TerminalWindow`); confirm it inherits `hidden lg:block` and adds no layout shift

**Result:** verified
**Checkpoint:** `a2be45b`
**Evidence:** conductor/tracks/20261211-add-pixel-companion-hero/verification/phase-1.md

<!--
The primary appends after acceptance:
**Result:** verified
**Checkpoint:** <short-sha>
**Evidence:** conductor/tracks/20261211-add-pixel-companion-hero/verification/phase-1.md
-->

## Phase 2: Walk cycle, motion safety, and tests

- **Goal:** Periodic edge-walking with rest pauses, reduced-motion static
  behavior, and tests pinning interaction and motion safety.
- **Depends on:** Phase 1
- **Covers:** FR-4, FR-6, AC-3, AC-4, AC-5, AC-6
- **Touches:** `src/components/features/home/PixelCompanion.tsx`,
  `src/components/features/home/PixelCompanion.css`,
  `src/components/features/home/__tests__/PixelCompanion.test.tsx`,
  `conductor/tracks/20261211-add-pixel-companion-hero/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P2.T1: Walk cycle along the terminal edge** — covers: FR-4 — add the periodic walk (CSS-driven timeline preferred: walk-cycle frames + short horizontal shuffle along the top edge, rest pauses between walks, front-facing frames so no flip logic) without disturbing the idle loop or speech behavior
- [x] **P2.T2: Reduced-motion and responsive safety** — covers: FR-6 — ensure `@media (prefers-reduced-motion: reduce)` (and any JS matchMedia use) yields a static frame with no bob/walk while speech activation still works, and verify below-`lg` absence plus no horizontal overflow at `lg` widths
- [x] **P2.T3: Component tests and final verification** — covers: FR-6 — add `PixelCompanion` tests (activation cycles `aria-live` speech text, idle/walk animation hooks present, reduced-motion static class/behavior) and record provenance (px version, export command, recipe location or fallback script) plus the full Phase 2 Verification results in phase evidence

**Result:** verified
**Checkpoint:** `135d9f4`
**Evidence:** conductor/tracks/20261211-add-pixel-companion-hero/verification/phase-2.md

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 2
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** — covers: <finding ID>
-->

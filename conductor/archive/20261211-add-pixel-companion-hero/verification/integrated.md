# Integrated Verification — Add pixel companion character to the hero

- Track: `20261211-add-pixel-companion-hero`
- Date: 2026-12-11
- Branch: `t3/implement-pixel-companion-hero`
- Base: `main` @ `33b60446e2d42d540c9e8a9b308aa8f28fcdaa3f`
- Head at verification: `b5d890e` (Phase 2 plan record)

## Result

verified

## Phase summary

| Phase | Result | Checkpoint | Evidence |
| --- | --- | --- | --- |
| 1 — Sprite production and companion component | verified | `a2be45b` | `verification/phase-1.md` |
| 2 — Walk cycle, motion safety, and tests | verified | `135d9f4` | `verification/phase-2.md` |

## Commands (primary, independent re-runs)

| Check | Command | Exit | Summary |
| --- | --- | --- | --- |
| Static + unit + build | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` | 0 | tsc clean; Biome 0 errors (21 pre-existing warnings, unchanged); format clean; vitest 63 files / 315 tests passed (310 baseline + 5 new `PixelCompanion` tests); `vite build` succeeded |
| Coverage | `pnpm test:coverage` | 0 | Statements 50.29%, Branches 49.22%, Functions 36.96%, Lines 50.89% — above the ratchet gate (≥40% lines, ≥30% functions) |
| Visual (browser, production-equivalent dev server with placeholder `VITE_CONVEX_URL`) | T3 preview at 1280px and 800px widths | — | See Acceptance criteria AC-1/AC-4/AC-5 rows |

## Acceptance criteria (integrated)

| ID | Criterion | Integrated evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Pixel robot visible on the hero terminal's top edge at `lg`+, sprite pixelated | Browser at 1280px: `.pixel-companion` found at 48×60px on the terminal top edge; sprite computed animations `pixel-companion-timeline, pixel-companion-bob` running; sampled `background-position: -192px 0px` (= walk-3 frame) proving stepped frame playback; `image-rendering: pixelated` via Phase 1 CSS | verified |
| AC-2 | Idle animation (blink/bob) loops while resting | Phase 1 evidence + integrated browser sample above (timeline includes idle-1/idle-2 blink segments during 6s of each 10s cycle; bob is an independent 1.2s stepped track) | verified |
| AC-3 | Activation cycles speech lines, updates `aria-live`, auto-hides | Unit tests (5 `PixelCompanion` tests: named button, all six lines in order + wrap, `data-state="speaking"`, fake-timer auto-hide at 3200ms) and browser: click set `data-state="speaking"`, bubble text `$ whoami` (second line) at opacity 1 | verified |
| AC-4 | Reduced motion: static frame, no bob/walk, speech still works | CSS inspection (phase-2.md): `@media (prefers-reduced-motion: reduce)` sets `animation: none` on button + sprite, static idle-1; speech is JS state, unit-tested with reduced-motion hooks pinned. jsdom/browser tooling here cannot emulate the media query, so this criterion rests on CSS inspection + tests, as recorded in phase-2.md | verified |
| AC-5 | Full verification incl. build; no horizontal overflow; nothing below `lg` | Full chained command exit 0 incl. `pnpm build`; coverage above ratchet; browser at 1280px: `scrollWidth == innerWidth` (no overflow); browser at 800px: hero column `display: none`, companion rect 0×0 (nothing rendered, no space reserved) | verified |
| AC-6 | Provenance recorded (px version, export command, recipe location; no fallback) | `verification/phase-1.md` Provenance + recipe Appendix (px HEAD `44021dbf…`, export command, recipe sha256, final `ok: true` validation verbatim); sheet unchanged in Phase 2 | verified |

## Cross-phase consistency

- Sheet geometry from Phase 1 (6× 16×20 frames, `background-size: 288px 60px` at 3×) is exactly what the Phase 2 timeline steps through (`0`, `-48px` blink, `-96px`…`-240px` walk); no regeneration, no drift.
- Placement contract unchanged across phases: companion is a sibling of `TerminalWindow` inside the existing relative `hidden lg:block` wrapper (not inside `TerminalWindow`, which clips with `overflow-hidden`); Phase 2 added no markup outside that contract (`src/routes/index.tsx` untouched in Phase 2).
- Speech behavior from Phase 1 was not modified by the walk work (Phase 2 diff on the TSX is the doc comment; cycling/auto-hide tests from AC-3 pass unchanged).

## Risks / notes

- AC-4 (stylesheet media query) cannot be executed by jsdom; verification is CSS inspection plus DOM-hook/speech tests. Acceptable residual risk: low (declarative `animation: none`).
- Visual check used a dev server with placeholder `VITE_CONVEX_URL=https://convex.example.com` (no real backend); the hero is static markup, and `pnpm build` (real build) passed separately.
- Lint retains 21 pre-existing repo warnings (unchanged from Phase 1 baseline); no new warnings in touched files.

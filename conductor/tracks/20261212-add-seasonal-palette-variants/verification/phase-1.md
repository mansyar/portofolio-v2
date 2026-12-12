# Phase 1 Verification — Seasonal palette variants for the pixel companion

- Track: `20261212-add-seasonal-palette-variants`
- Phase: 1
- Date: 2026-12-12
- Branch: `feat/20261212-add-seasonal-palette-variants`
- Base commit: `82ebeaa5d86edd6c777e205dbedef7f50316bb56`
- Head at verification: `e34579f0f44a70bf171b97fb81544c8bbe17f2e6` (this evidence commit follows)
- Result: PASS

## Commits

| Task | Commit | Summary |
|---|---|---|
| P1.T1 | `e5df045` | feat(home): add seasonal palette sheets and sprite selectors |
| P1.T2 | `7fc6267` | feat(home): resolve seasonal palette by date with explicit override |
| P1.T3 | `e34579f` | test(home): cover seasonal palette resolver boundaries and override |

## Commands run

| Command | Exit | Notes |
|---|---|---|
| `node D:\Projects\px\dist\cli.js validate --file .conductor/evidence/seasonal/companion-{winter,ramadan,eid}.px.json` (+ base rework check) | 0 | `ok:true` for all four recipes; canvas 16×20, bounds x2 y0 w12 h20, 168 painted px (same as base). Findings: LOW_CONTRAST warning vs the `#808080` probe plus BANDING/CLUSTER_THIN infos — same kinds as the base recipe. |
| `node D:\Projects\px\dist\cli.js render --file <recipe> --out .conductor/evidence/seasonal/companion-<season>.png --export` | 0 | All four renders `ok:true`. The base-reworked control render reproduced the shipped base sheet byte-for-byte (sha256 below), proving the derivation. |
| `pnpm test src/components/features/home/__tests__/PixelCompanion.test.tsx` | 0 | 39 passed (targeted pre-check) |
| `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` | 0 | type-check clean; lint/format clean with 21 pre-existing warnings + 1 info (none in touched files, incl. the biome.json schema-version info); tests 65 files / 399 passed; production build succeeded |

## Acceptance criteria

| AC | Result | Evidence |
|---|---|---|
| AC-1 — seasonal sheets exist at base geometry | PASS | Three new sheets in `public/`, each 96×20 RGBA (see sheet table); px validate/render `ok:true` |
| AC-2 — date windows resolve winter/ramadan/eid/base | PASS | `seasonForDate` boundary tests: Dec 25 & Jan 15 & Dec 1 → winter; Jan 16 & Nov 30 → base; Feb 17 2027 → base; Feb 18 & Mar 19 2027 → ramadan; Mar 20 & Mar 24 2027 → eid; Mar 25 2027 & Jun 15 → base |
| AC-3 — explicit `palette` prop overrides the date | PASS | Component test: `palette="eid"` at a mocked June date renders `data-palette="eid"`; explicit `"base"` in December renders `data-palette="base"` |
| AC-4 — all variants carry the palette | PASS | `data-palette` asserted on hero button, lost button (explicit ramadan), and footer span (explicit winter; date-resolved eid) |
| AC-5 — base sheet, timelines, and motion untouched | PASS | `public/companion-sheet.png` sha256 unchanged before/after; CSS diff adds only three `background-image` selectors — no keyframes, timelines, bob/hop, or reduced-motion rules changed |
| AC-6 — existing behavior preserved | PASS | Full suite green (399 tests); all pre-existing RM-13/RM-14 companion cases unmodified and passing; speech pools, aria labels, timers unchanged |

## Sheets (dimensions vs base)

| Sheet | Size | Bytes | sha256 |
|---|---|---|---|
| `public/companion-sheet.png` (base) | 96×20 RGBA | 370 | `528569a679b0dd0e9a17d3924a1b2cb3c9d202f36243d1916b06ce312b4507ea` |
| `public/companion-sheet-winter.png` | 96×20 RGBA | 376 | `939f046d2a59ca41afd4318b1cef890d72176f81c1444095683f53b5de2e16cb` |
| `public/companion-sheet-ramadan.png` | 96×20 RGBA | 373 | `03f1453ad6028ba8c7439254540074ba8a57a86cde1f58bdbab33ba5fdf7cabb` |
| `public/companion-sheet-eid.png` | 96×20 RGBA | 375 | `3febaa11e069c9804bd4487fafb36634a90ebb85906c27a6408b7e879acbc8cf` |

Base sheet sha256 before work and after verification: identical
(`528569a679b0dd0e9a17d3924a1b2cb3c9d202f36243d1916b06ce312b4507ea`) — byte-identical.

Geometry is the base 6-frame layout: 16×20 frames (idle-1, idle-2 blink,
walk-1..4) in a single 96×20 row, so the existing CSS timelines drive every
palette unchanged. Seasonal recipes swap the palette families and repaint
existing pixels with in-grid accents (winter snow cap + scarf band; ramadan
gold collar + studs; eid pink collar + studs), keeping the painted-pixel
count at the base 168. Enlarged preview renders were visually inspected:
identical silhouette and frame sequence (including the blink frame) with
distinct seasonal colorways.

## Recipe provenance

- Tool: px CLI at `D:\Projects\px\dist\cli.js` (node v24.22.2)
- Recipes: `.conductor/evidence/seasonal/companion-{winter,ramadan,eid}.px.json`,
  derived from the base recipe in the archived track's phase-1 evidence
  (`conductor/archive/20261211-add-pixel-companion-hero/verification/phase-1.md`)
  with the RM-11 rework deltas applied (limb/shell outline and base tones,
  idle-2 eye dashes); generator script `.conductor/evidence/seasonal/generate_recipes.py`;
  control recipe `.conductor/evidence/seasonal/companion-base-reworked.px.json`
- Render outputs + `.meta.json` sidecars: `.conductor/evidence/seasonal/`
  (the `.conductor/` tree is gitignored, so recipes stay as local provenance;
  the committed artifacts are the px-rendered sheets in `public/`)

## Deviations

- `PixelCompanion.tsx` is 228 lines, above the ~200-line module guide. The
  resolver stayed in-module per this track's plan (no new file extracted);
  the addition is self-contained (palette type, window constants, pure
  `seasonForDate`) and does not entangle the speech logic.
- One resolver boundary case beyond the brief's list was added
  (Feb 18, 2026 → base) to pin the 2027 year-lock.
- The test file's import line was extended to include `seasonForDate`;
  all pre-existing test cases are byte-unmodified, new coverage is appended
  in two new describe blocks.

## Notes

- Palette resolution happens at render: explicit `palette` prop wins
  (including `"base"`); otherwise `seasonForDate(new Date())` using local
  calendar parts (`getFullYear`/`getMonth`/`getDate`), so the window follows
  the viewer's local date with no UTC-midnight surprises.
- Winter recurs annually (Dec 1–Jan 15 inclusive, cross-year); Ramadan/Eid
  windows are fixed to the 2027 dates named in the spec.
- No call sites were changed: hero/lost/footer render the seasonally
  resolved palette automatically.

## Primary verification

- Verified by the primary agent independently of the phase report.
- Deterministic guard: working tree clean, no state/secret violations, changed
  files match plan `Touches` (evidence file included), `can_squash: true`,
  plan progress 1 phase / 3 tasks.
- Diff inspected: `seasonForDate` uses local calendar parts with named window
  constants (winter Dec 1–Jan 15 cross-year; Ramadan/Eid locked to 2027);
  explicit `palette` prop (including `"base"`) wins over the resolver;
  `data-palette` threaded to hero/lost/footer roots; CSS diff adds only the
  three `background-image` selectors — keyframes, timelines, bob/hop, and
  reduced-motion rules untouched; speech/aria/timers unchanged.
- Sheets visually inspected: winter (cool tint), ramadan (green-gold), eid
  (bright magenta) variants preserve the base silhouette/frame sequence at
  96×20; base sheet sha256 unchanged
  (`528569a679b0dd0e9a17d3924a1b2cb3c9d202f36243d1916b06ce312b4507ea`).
- Primary command: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
  — exit 0 (type-check clean; lint/format clean apart from 21 pre-existing
  warnings + biome.json schema info elsewhere in the repo; 65 files / 399
  tests passed; production build succeeded).
- Accepted deviations: `PixelCompanion.tsx` at 228 lines (resolver kept
  in-module per plan); one extra Feb 18 2026 → base boundary case; px recipes
  remain local provenance under gitignored `.conductor/evidence/seasonal/`.
- Result: verified.

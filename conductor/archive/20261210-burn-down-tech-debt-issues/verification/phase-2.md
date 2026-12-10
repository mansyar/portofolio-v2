# Phase 2 Verification — Contrast R1–R7 to AA

- **Track:** 20261210-burn-down-tech-debt-issues — Burn down open tech-debt issues and reconcile stale docs
- **Phase:** 2 of 3
- **Date:** 2026-12-10
- **Branch:** `chore/20261210-burn-down-tech-debt-issues`
- **Phase base:** `029ba5380dc792d6c3e4d4e48d113ec3878b0542`
- **Head (pre-evidence):** `7a400801a5eb3425c4f9ae6da631fae4068717f8` (this evidence file is committed on top)
- **Result:** verified — every R1–R7 pair now measures at or above AA for its text-size
  class in both themes; the `product-guidelines.md` known-gaps row is closed.

## Methodological statement

**jsdom cannot evaluate CSS.** The evidence below is static source evidence plus
**arithmetic computation** of WCAG 2.x contrast ratios — not runtime proof of rendered
pixels.

**Computation:** a Python script (`.conductor/evidence/contrast-phase2.py`, candidate
search; `.conductor/evidence/contrast-phase2-final.py`, final pairs — gitignored
`.conductor/evidence/` per workflow) applying the same formula as the archived Phase 5
audit uniformly:

- channel linearisation: `c = s/255`; `c ≤ 0.03928 ? c/12.92 : ((c+0.055)/1.055)^2.4`
- luminance: `L = 0.2126·R + 0.7152·G + 0.0722·B`
- ratio: `(L_light + 0.05) / (L_dark + 0.05)`, larger over smaller
- alpha overlays (input-wrapper `rgba(0,0,0,.2)`, admin badge tints, placeholder
  opacity) are pre-composited onto their backing surface before the ratio is taken.

**Cross-check:** the script reproduces every BEFORE ratio recorded in
`conductor/archive/20261026-accessibility-wcag-aa/verification/phase-5.md` (P5.T1/P5.T4)
exactly at two decimals (3.65, 3.35, 3.52, 3.23, 3.53, 3.24, 2.99, 2.78, 2.32, 3.88,
4.82, 4.49, 5.11, 5.36, 5.89, 5.95, 5.89, 5.40, 7.84, 6.89, 2.79, 1.69), which validates
the arithmetic independently of the hand computation used in the archived audit.

Surfaces: **dark** — bg `#300a24`, surface `#3d0a2e`, aubergine `#2c001e` (footer/card
titlebar, fixed in both themes); **light** — bg `#ffffff`, surface `#f5f5f5`. The admin
shell renders on fixed dark surfaces in both themes (`.admin-layout` pin, see below).
Light-surface scenarios are reached via `@media (prefers-color-scheme: light)` and
`:root.light`; manual dark under an OS-light preference is pinned back to the dark-theme
values in `:root.dark`, mirroring the existing text-secondary fix.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | `biome check .` — 21 pre-existing warnings in untouched files (`noArrayIndexKey`, `useOptionalChain`, `noNonNullAssertion`); no new warnings; no errors |
| static | `pnpm format:check` | 0 | `biome check .` clean |
| unit | `pnpm test` | 0 | 60 test files passed, 280 tests passed |

Exact verification, run foreground as one chain: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` — exit 0. (First attempt failed only on a Biome format diagnostic in `src/components/ui/badge.tsx` introduced by this phase's line-length change; the line was wrapped as the formatter requires and the full chain re-ran green — retry 1 of 2.)

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-3 | Evidence table lists measured ratios for R1–R7 in both themes, each meeting AA for its text-size class (or the pair removed); `product-guidelines.md` known-gaps row closed/re-scoped accordingly | R1–R7 before/after tables below (all pairs are normal-text class, threshold 4.5:1; no pair needed removal). `conductor/product-guidelines.md` sub-AA row now reads **Closed by track `20261210-burn-down-tech-debt-issues`, Phase 2**, and the following paragraph no longer calls it remaining debt | pass |

## R1–R7 before/after measured ratios

Token values after (`src/styles/variables.css`): orange dark `#ea5927`, orange light
`#c03d10`, orange filled `#c03d10`, orange filled-hover `#a9340b`, cyan dark `#06989a`,
cyan light `#05767a`, green dark `#4e9a06`, green light `#3a7404`, red dark-theme
`#e68080`, red light-theme/fill `#cc0000`, placeholder dark `#aea79f`, placeholder light
`#524c45`, badge-success text `#69a92b`. Before values are the Phase 5 audit's.

### R1 — ubuntu-orange small text on light surfaces (normal text, ≥ 4.5)

Fix: light-theme override `--color-ubuntu-orange-light: #c03d10`. The dark value was
also nudged `#e95420 → #ea5927` because the audit's own dark-surface measurement
(4.49:1) fails the normal-text threshold by rounding; the nudge clears it with margin
and changes no filled-surface pairing (see R4).

| Pair | Before | After |
| --- | --- | --- |
| orange on `#ffffff` (light bg) | 3.65 FAIL | **5.36 PASS** (`#c03d10`) |
| orange on `#f5f5f5` (light surface) | 3.35 FAIL | **4.92 PASS** (`#c03d10`) |
| orange on `#300a24` (dark bg) | 4.82 PASS | **4.99 PASS** (`#ea5927`) |
| orange on `#3d0a2e` (dark surface) | 4.49 FAIL (normal) | **4.65 PASS** (`#ea5927`) |

### R2 — terminal-cyan links on light surfaces (normal text, ≥ 4.5)

Fix: light-theme override `--color-terminal-cyan-light: #05767a`.

| Pair | Before | After |
| --- | --- | --- |
| cyan on `#ffffff` | 3.52 FAIL | **5.41 PASS** |
| cyan on `#f5f5f5` | 3.23 FAIL | **4.97 PASS** |
| cyan on `#300a24` (dark, unchanged) | 4.99 PASS | 4.99 PASS |
| cyan on `#3d0a2e` (dark, unchanged) | 4.66 PASS | 4.66 PASS |

### R3 — terminal-green on light surfaces (normal text, ≥ 4.5)

Fix: light-theme override `--color-terminal-green-light: #3a7404` (sRGB ×0.75 of
`#4e9a06`, hue preserved). The footer status (fixed aubergine in both themes) pins to
`--color-terminal-green-dark`, and `.markdown-content pre code` pins likewise for the
fixed-dark pre background — without the pins the light green would regress those pairs
to 3.27:1 (aubergine) and 2.87:1 (dark surface).

| Pair | Before | After |
| --- | --- | --- |
| green on `#ffffff` | 3.53 FAIL | **5.71 PASS** (`#3a7404`) |
| green on `#f5f5f5` | 3.24 FAIL | **5.23 PASS** (`#3a7404`) |
| green on `#300a24` (dark, unchanged) | 4.98 PASS | 4.98 PASS |
| green on `#3d0a2e` (dark, unchanged) | 4.64 PASS | 4.64 PASS |
| green on aubergine (footer status, both themes) | 5.28 PASS | 5.28 PASS (pinned) |
| green in markdown pre on `#3d0a2e` (both themes) | 4.64 PASS | 4.64 PASS (pinned) |

### R4 — white on ubuntu-orange button labels, both themes (normal text, ≥ 4.5)

**Choice documented:** a single shared orange cannot satisfy both roles — white text on
orange at 4.5:1 needs `L ≤ 0.1833` while orange text on `#300a24` at 4.5:1 needs
`L ≥ 0.2187` — so the roles split rather than darkening the brand orange brand-wide
(which would break dark accent text) or switching button text to a dark colour
(larger visual change). Filled surfaces that carry white text now use
`--color-ubuntu-orange-filled: #c03d10` (the pre-existing hover precedent), with hover
`--color-ubuntu-orange-filled-hover: #a9340b`. The accent token stays bright for text.

| Pair | Before | After |
| --- | --- | --- |
| white on orange fill (both themes) | 3.65 FAIL | **5.36 PASS** |
| white on orange fill hover (both themes) | 5.36 PASS | **6.60 PASS** |

Surfaces moved to the filled token: `.btn-primary` (`button.css`), editor toolbar active
state (`RichTextEditor.css`), and — see Deviations — every Tailwind `bg-(--color-ubuntu-orange) text-white`
surface: Badge default variant, Pagination current page, NotFound CTA, AnalyticsWidget
range tab, AdminSidebar count badge, BlogPostForm status toggle.

### R5 — terminal-red on dark surfaces (normal text, ≥ 4.5)

Fix: the base `--color-terminal-red` is now the dark-theme value `#e68080`; the light
blocks override it with `--color-terminal-red-light: #cc0000` (the original, which
passes on light surfaces), `:root.dark` and the admin pin re-pin the dark value, and
the one white-on-red fill (bulk danger hover) pins to the light token as its fill.
Toast titles, admin error badges, and every other red-text usage consume the token, so
they pick up the per-theme value with no component changes.

| Pair | Before | After |
| --- | --- | --- |
| red on `#300a24` (dark bg) | 2.99 FAIL | **6.50 PASS** (`#e68080`) |
| red on `#3d0a2e` (dark surface) | 2.78 FAIL | **6.06 PASS** (`#e68080`) |
| red on badge-error blend `rgba(231,76,60,.15)` over `#3d0a2e` | 2.32 FAIL | **5.05 PASS** |
| red on badge-error blend over `#300a24` | 2.49 FAIL | **5.43 PASS** |
| red on `#ffffff` / `#f5f5f5` (light, unchanged value) | 5.89 / 5.40 PASS | 5.89 / 5.40 PASS |
| white on red fill `#cc0000` (bulk danger hover, both themes) | 5.89 PASS | 5.89 PASS (pinned fill) |

### R6 — placeholders (normal text, ≥ 4.5)

Fix: `.input::placeholder` renders at `opacity: 1` in a dedicated
`--color-placeholder-text` token (dark `#aea79f`; light `#524c45`, chosen because the
input wrapper's `rgba(0,0,0,.2)` blend over `#f5f5f5` is `#c4c4c4`, where the
secondary-light grey reaches only 3.20:1). The contact textarea keeps its fixed-dark
`--color-surface-dark` background in both themes, so its placeholder pins to warm grey
and its typed text to the dark primary — see Deviations.

| Pair | Before | After |
| --- | --- | --- |
| placeholder on dark wrapper (over `#300a24`) | 2.79 FAIL (opacity .5) | **7.78 PASS** |
| placeholder on dark wrapper (over `#3d0a2e`) | 2.74 FAIL (opacity .5) | **7.41 PASS** |
| placeholder on light wrapper (over `#ffffff`) | 1.74 FAIL (opacity .5) | **5.28 PASS** |
| placeholder on light wrapper (over `#f5f5f5`) | 1.69 FAIL (opacity .5) | **4.86 PASS** |
| contact textarea placeholder `gray-500` → warm grey on `#3d0a2e` (both themes) | 3.39 FAIL | **6.89 PASS** |

### R7 — admin badge-success green on blended background (normal text, ≥ 4.5)

Fix: dedicated token `--color-badge-success-text: #69a92b` for
`.admin-badge.success` text. Lowering the blend alpha alone was measured insufficient
(≤ 4.45:1 over `#3d0a2e` at alpha .05), so the text colour brightens instead; the
tint stays. The badge exists only inside the always-dark admin shell, so the ratio is
the same in both themes.

| Pair | Before | After |
| --- | --- | --- |
| badge-success text on `rgba(46,204,113,.15)` over `#3d0a2e` | 3.88 FAIL | **4.77 PASS** |
| badge-success text on blend over `#300a24` | 4.08 FAIL | **5.01 PASS** |

### Regression pairs re-measured (tokens changed above)

Dark-first parity check — every pair sharing a changed token, both themes:

| Pair | After | Verdict |
| --- | --- | --- |
| orange accent on dark bg / dark surface / aubergine | 4.99 / 4.65 / 5.29 | PASS (normal) |
| footer link hover (pinned dark orange) on aubergine, both themes | 5.29 | PASS (normal) |
| focus ring, light orange on `#ffffff` / `#f5f5f5` (UI, ≥ 3.0) | 5.36 / 4.92 | PASS |
| black on green-dark fill (bulk success hover, both themes) | 5.95 | PASS (unchanged) |
| badge terminal variant green-dark on black, both themes | 5.95 | PASS |
| cyan/green dark pairs | unchanged (see R2/R3) | PASS |
| admin shell (all accent tokens pinned to dark values) | = dark column above | PASS in both themes |
| AnalyticsWidget error text (admin-only, pinned) on red/10 tint over `#3d0a2e` | 5.20 | PASS |

Decorative, non-text uses of the tokens (traffic-light dots, status dots, blur glows,
the aria-hidden input `>` prompt) carry no text and are unchanged in role; the light
overrides only deepen their colour in light mode.

## Tasks

| Task | Status |
| --- | --- |
| P2.T1 — token and component fixes per R1–R7 | Done |
| P2.T2 — measured-ratio evidence + guidelines row closed | Done |

## Commits

- `a35b45b7911a72b70fc4b7808dcf3469562116d2` — fix(a11y): bring R1-R7 contrast pairs to AA in both themes
- `7a400801a5eb3425c4f9ae6da631fae4068717f8` — docs(a11y): close R1-R7 contrast known-gaps row

## Deviations

- **TSX class changes outside the CSS-only Touches (R4, strictly required):** a
  CSS-only fix to `.btn-primary` would leave six other white-on-orange text surfaces
  at 3.65:1. Each moved from `bg-(--color-ubuntu-orange)` to
  `bg-(--color-ubuntu-orange-filled)` (same `text-white`): `src/components/ui/badge.tsx`
  (default variant; the terminal variant in the same file also pins its green/border to
  `--color-terminal-green-dark` because its background is fixed black),
  `src/components/ui/pagination.tsx`, `src/components/NotFound.tsx`,
  `src/components/features/AnalyticsWidget.tsx`, `src/components/layout/AdminSidebar.tsx`,
  `src/components/features/BlogPostForm.tsx`. Grep confirms no
  `bg-(--color-ubuntu-orange) … text-white` surface remains.
- **Contact textarea (`src/routes/contact.tsx`, R6 as flagged in the brief):**
  `placeholder:text-gray-500` → `placeholder:text-(--color-warm-grey)`. Because the
  textarea's background is the fixed-dark `--color-surface-dark` in both themes, its
  typed text also pins from `text-(--color-text-primary)` to
  `text-(--color-text-primary-dark)` — in light theme the typed text measured 1.14:1
  (near-black on dark purple), so the placeholder pair could not be made coherent
  without it. Measured after: placeholder 6.89 PASS, typed text 16.39 PASS, both themes.
- **Fixed-dark pins within CSS Touches (regression prevention, not new scope):**
  `.admin-layout` extended to pin orange/green/cyan/red/placeholder tokens to their
  dark values (`globals.css`); footer link-hover/status/dot pin dark orange/green
  (`Footer.css`); `.markdown-content pre code` pins dark green (`globals.css`). Each
  preserves the exact pre-phase rendered pair on its fixed-dark surface.
- **No test changes:** grep over `src/**/__tests__` found no test pinning the old
  colours or classes (the mobile-nav active-state assertion matches the unchanged
  `--color-ubuntu-orange` token name). jsdom cannot evaluate CSS, so no runtime
  contrast test was added — consistent with Phases 4–5 of the archived a11y track.

## Notes

- Lint reports 21 warnings, all pre-existing in files outside this phase's changes;
  none were introduced (baseline from Phase 1 evidence unchanged).
- No new dependencies; no `plan.md`/`spec.md`/`metadata.json`/`tracks.md`/`review.md`/`pr.md` edits.
- The shared-token alternatives were measured and rejected where they break a sibling
  pair: brand-wide orange darkening (dark accent text would fall to ~3.3:1),
  white-text-on-bright-red fills (2.70:1 — hence the pinned bulk-danger fill), and
  badge-blend alpha reduction alone (≤ 4.45:1 over the dark surface).
- `product-guidelines.md` still contains the older open question about light-mode
  contrast budget and a sentence noting warm grey's light-surface failure for the
  *shared* token; both remain accurate as written (the theme-flipping secondary token,
  not the shared value, is what renders in light mode) and were left untouched as
  out of this phase's scope.

## Primary verification

- **Date:** 2026-12-10
- **Command:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` (exact phase command, run synchronously by primary)
- **Exit:** 0 — type-check clean; lint exit 0 with the same 21 pre-existing warnings, none new; format:check clean; 60 test files / 280 tests passed.
- **Ratio cross-check:** primary recomputed WCAG luminance ratios independently (`.conductor/evidence/primary-phase2-check.py`): R1 #c03d10 on #ffffff 5.36 / #f5f5f5 4.92, dark #ea5927 on #3d0a2e 4.65, R2 4.97, R3 5.23, R4 white-on-#c03d10 5.36, R5 #e68080 on #3d0a2e 6.06 and badge-error blend 5.05, R7 badge-success blend 4.77 — all match the evidence table exactly; BEFORE values also reproduce the archived Phase 5 audit (3.65, 4.82).
- **Remaining surfaces:** grep for `bg-(--color-ubuntu-orange)` shows only non-text uses (skill bar fill, decorative overlay, blur glow) — no white-on-orange text surface remains on the bright token.
- **Correction:** primary fixed the track id in the guidelines row and this file (`20261010-…` → `20261210-…`).
- **Phase guard:** squash allowed. Flagged `conductor/product-guidelines.md` is the plan-listed P2.T2 Touch; TSX deviations (R4 filled-token surfaces, contact textarea) accepted as strictly required and recorded above.
- **Verdict:** Phase 2 verified; AC-3 passes.

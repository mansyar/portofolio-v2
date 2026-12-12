## Summary

Adds a date-resolved seasonal palette to the pixel companion: a pure `seasonForDate(date)` resolver (winter Dec 1ΓÇôJan 15 cross-year; Ramadan Feb 18ΓÇôMar 19 2027; Eid Mar 20ΓÇôMar 24 2027; `base` otherwise), an explicit `palette` prop that overrides the resolver, three px-authored seasonal sprite sheets (`winter`, `ramadan`, `eid`) at the base sheet's exact 96├ù20 / 6-frame geometry, and `data-palette` on all three companion roots (hero, lost, footer). Speech pools, aria labels, timers, and variant dispatch are unchanged.

## Track

- **ID:** `20261212-add-seasonal-palette-variants`
- **Type:** `feature`
- **Spec:** [`conductor/archive/20261212-add-seasonal-palette-variants/spec.md`](conductor/archive/20261212-add-seasonal-palette-variants/spec.md)
- **Plan:** [`conductor/archive/20261212-add-seasonal-palette-variants/plan.md`](conductor/archive/20261212-add-seasonal-palette-variants/plan.md)
- **Review:** [`conductor/archive/20261212-add-seasonal-palette-variants/review.md`](conductor/archive/20261212-add-seasonal-palette-variants/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Seasonal sheets, resolver, and wiring | px seasonal sheets, pure date resolver + `palette` prop, all-roots `data-palette`, CSS selectors, boundary tests | verified | `ee6c16e` | Module is 228 lines (resolver kept in-module per plan); px recipes kept as local gitignored provenance, rendered sheets committed |

## Requirements

- [x] `FR-1` ΓÇö pure local-date `seasonForDate` resolver with named window constants (test: `src/components/features/home/__tests__/PixelCompanion.test.tsx`)
- [x] `FR-2` ΓÇö `palette?` prop; explicit value (incl. `"base"`) beats resolver; applies to hero/lost/footer
- [x] `FR-3` ΓÇö winter/ramadan/eid sheets at base geometry via px palette swaps; base sheet byte-unchanged
- [x] `FR-4` ΓÇö `[data-palette="..."]` `background-image` swaps only; timelines/hop/stationary/reduced-motion untouched
- [x] `FR-5` ΓÇö `data-palette` on every variant root incl. footer span; speech/aria/timers/dispatch unchanged
- [x] `FR-6` ΓÇö resolver boundary matrix, override, and per-variant `data-palette` tests; RM-13/RM-14 tests pass unmodified
- [x] `NFR-1` ΓÇö no new dependencies; static assets only
- [x] `NFR-2` ΓÇö pure, date-injected resolver; tests mock system time
- [x] `NFR-3` ΓÇö no persistence, network, or analytics added
- [x] `AC-1`..`AC-6` ΓÇö covered (see `verification/integrated.md`)

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261212-add-seasonal-palette-variants/verification/phase-1.md` |
| lint | `pnpm lint` | pass | Same; 21 pre-existing warnings in untouched files only |
| format | `pnpm format:check` | pass | Same |
| test | `pnpm test` | pass | Same; 65 files / 399 tests passed |
| build | `pnpm build` | pass | Same |
| visual smoke | playwright-cli + production server | pass | `verification/integrated.md` ΓÇö winter roots on `/`, 404 lost, footer (2026-12-12 is in-window) |

## Media

![Winter palette live on the home page hero](https://github.com/user-attachments/assets/61d75ef2-ad8c-4417-82ab-ecd73f7bb3a3)

Home page captured 2026-12-12 (in the winter window) against a local dev server on the `ee6c16e` code tree: the hero companion renders the cool-toned winter sheet. Ramadan/eid sheets are visible only inside their 2027 windows (or via the explicit `palette` prop) and are pinned by unit tests and geometry/palette evidence in `verification/phase-1.md`.

## Review

- **Verdict:** `PASS`
- **Rounds:** 1
- **Fixed:** 0 findings
- **Accepted/deferred:** 0 (see `review.md`)

## Deviations and risks

- `PixelCompanion.tsx` is 228 lines, above the ~200-line style guide: the resolver stays in-module per the plan instead of a new file. No behavioral impact.
- Ramadan/Eid windows are year-locked to 2027 by spec (no Hijri computation, no new dependencies): from 2028 those dates resolve to `base` until the windows are updated by a follow-up track.
- Seasonal sheets were authored by recoloring the base px recipe (`node D:\Projects\px\dist\cli.js`); the base-reworked control reproduced the shipped base sheet exactly, and the base PNG is byte-unchanged. px recipes live under gitignored `.conductor/evidence/seasonal/` as local provenance.

## Follow-ups

- none

## Rollback

```bash
# Squash commit
git revert --no-edit <squash-commit>
```

No migrations, feature flags, or data changes ΓÇö reverting the squash removes the seasonal sheets, resolver, and prop, restoring the single base sheet everywhere.


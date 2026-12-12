# Review: Add seasonal palette variants for pixel companion

- **Track:** `20261212-add-seasonal-palette-variants`
- **Type:** `feature`
- **Branch:** `feat/20261212-add-seasonal-palette-variants`
- **Range:** `c535ebc90c8aaedcf89b5b0f934c149518473169..13940a950cb413179c62afffbe68254503415a83`
- **Date:** `2026-12-12T05:33:09Z`
- **Verdict:** `PASS`

## Summary

Read-only delegate review (inherit target) of the full track diff found no
findings. The resolver uses local calendar parts correctly for the cross-year
winter window and the year-locked 2027 Ramadan/Eid windows, explicit `palette`
(including `"base"`) wins over the resolver, and `data-palette` reaches the
hero, lost, and footer roots. CSS adds only higher-specificity
`background-image` swaps; speech, aria, timers, timelines, stationary, and
reduced-motion rules are untouched. All three seasonal sheets are 96×20 with
distinct palettes and the base sheet is byte-unchanged. The reviewer noted the
primary's review-brief coverage table used plan-task numbering rather than spec
FR/AC numbering; on the spec numbering below, every FR/NFR/AC is covered.

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `verification/phase-1.md` primary verification; reused per freshness rule |
| lint | `pnpm lint` | pass | Same; 21 pre-existing warnings in untouched files, none in touched files |
| format | `pnpm format:check` | pass | Same |
| test | `pnpm test` | pass | Same; 65 files / 399 tests passed |
| build | `pnpm build` | pass | Same; re-run during integrated smoke, exit 0 |
| visual smoke | playwright-cli + production server | pass | `verification/integrated.md` (winter roots on `/`, lost, footer) |

Checks were reused, not re-run: `verification/integrated.md` passed all layers
and `git diff <integrated-commit>..HEAD -- . ':!conductor'` is empty (no code
changed after integrated verification).

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T2 pure `seasonForDate` local-parts resolver, named window constants | Boundary tests in `PixelCompanion.test.tsx` (Dec 1/25, Jan 15/16, Nov 30, Feb 17/18 2027, Mar 19/20/24/25/26 2027, mid-year) | covered |
| FR-2 | P1.T2 `palette?` prop, explicit wins, all variants | Precedence tests (`eid` at June, `base` on in-window dates, `ramadan` on lost) | covered |
| FR-3 | P1.T1 three px-authored sheets, base unchanged | `verification/phase-1.md` (96×20 each, distinct palettes, base sha256 unchanged) | covered |
| FR-4 | P1.T1/P1.T2 three `[data-palette=...]` `background-image` selectors | CSS diff (only background-image added); computed-style smoke resolves winter sheet | covered |
| FR-5 | P1.T2 `data-palette` on hero/lost/footer roots | Per-variant root tests; integrated smoke on `/`, 404 lost, footer | covered |
| FR-6 | P1.T3 boundary matrix + override + per-variant `data-palette` tests | Full suite 399 passed incl. unmodified RM-13/RM-14 companion tests | covered |
| NFR-1 | Static PNG assets, no new dependencies | `package.json` untouched in diff | covered |
| NFR-2 | Pure resolver, default `new Date()`, tests mock system time | Resolver + fake-timer tests | covered |
| NFR-3 | No persistence/network/analytics added | Diff inspection: render-only attribute | covered |
| AC-1 | FR-1/FR-4/FR-5 | Dec 25→winter, Jun 15→base tests + smoke | covered |
| AC-2 | FR-1 | Feb 18/Mar 19→ramadan, Mar 20/Mar 24→eid, Mar 25→base tests | covered |
| AC-3 | FR-2 | `palette="eid"` at mocked June test | covered |
| AC-4 | FR-5 | Lost/footer `data-palette` tests; footer still `aria-hidden` non-interactive span | covered |
| AC-5 | FR-3 | Geometry + base sha256 evidence in `phase-1.md` | covered |
| AC-6 | FR-6 | Full command exit 0; RM-13/RM-14 tests pass unmodified | covered |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- <none>

### Low

- <none>

## Overrides

- <none>

## Plan compliance

Single phase, all three tasks `[x]` with Result/Checkpoint/Evidence recorded;
the squashed checkpoint `ee6c16e` contains exactly the union of the plan's
`Touches` files. Recorded deviations: `PixelCompanion.tsx` at 228 lines
(resolver kept in-module per plan, above the ~200-line guide), one extra
Feb 18 2026→base boundary case, and px recipes kept as local gitignored
provenance under `.conductor/evidence/seasonal/` with the rendered sheets
committed in `public/`. No review-fix phase was needed.

## Out of scope

- <none>

## Debt

- <none>

## Doc sync

`none` — no README/docs topic mentions the pixel companion or seasonal
palettes (grep empty); the RM-15 roadmap row is retired in the completion
commit per the completion rules, not as a doc-sync edit.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS | 0 | 0 | 0 | 0 | 0 |

## Summary

Adds a `variant` prop to `PixelCompanion` with two new cameos: a stationary, interactive robot on the 404 page (`lost`, with time-aware greetings, escalation lines, and a verbatim generic pool) and a small decorative robot in the footer status line (`footer`, `aria-hidden`, no interaction). The existing hero cameo is the unchanged default.

## Track

- **ID:** `20261212-add-pixel-companion-cameos`
- **Type:** `feature`
- **Spec:** [`conductor/archive/20261212-add-pixel-companion-cameos/spec.md`](conductor/archive/20261212-add-pixel-companion-cameos/spec.md)
- **Plan:** [`conductor/archive/20261212-add-pixel-companion-cameos/plan.md`](conductor/archive/20261212-add-pixel-companion-cameos/plan.md)
- **Review:** [`conductor/archive/20261212-add-pixel-companion-cameos/review.md`](conductor/archive/20261212-add-pixel-companion-cameos/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Variant, lost and footer cameos | `variant` prop (hero default), lost + footer cameos, placements, tests | verified | `0719927` | Review fix `46537dd` (lost bubble centering) — see Review |

## Requirements

- [x] `FR-1` — `variant` prop; hero default behavior unchanged
- [x] `FR-2` — lost cameo: stationary button, RM-13 greeting precedence, escalation, verbatim generic pool
- [x] `FR-3` — footer cameo: decorative, `aria-hidden`, no button/bubble/timers
- [x] `FR-4` — placements in NotFound (replacing medallion) and Footer status line
- [x] `FR-5` — stationary CSS; hero keyframes untouched; reduced-motion handled
- [x] `FR-6` — tests updated/added in the three listed test files; hero tests unmodified
- [x] `NFR-1` — no new assets/sprites/dependencies
- [x] `NFR-2` — hero `className`/`data-state`/DOM contract preserved
- [x] `NFR-3` — no network/storage/analytics added
- [x] `AC-1`..`AC-6` — covered (see `verification/phase-1.md`)

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261212-add-pixel-companion-cameos/verification/integrated.md` |
| lint/format | `pnpm lint && pnpm format:check` | pass (21 pre-existing warnings in untouched files) | integrated.md |
| test | `pnpm test` | pass (65 files / 349 tests) | integrated.md |
| build | `pnpm build` | pass | integrated.md |

## Review

- **Verdict:** `PASS`
- **Rounds:** 1
- **Fixed:** 1 finding (F1, Medium: lost bubble clipped long lines at 360px — fixed by CSS-only centering/wrapping override in `46537dd`, confirmed by targeted re-review)
- **Accepted/deferred:** 0

## Deviations and risks

- Phase R1 review fix `46537dd`: `.pixel-companion--lost` bubble override (centered, viewport-bounded `max-width`, wrapping, recentered tail). CSS additions only; hero/footer rules byte-identical.
- Media: capture attempted but unavailable in the worktree — the dev server returns SSR 500 without `VITE_CONVEX_URL`, so no rendered screenshot could be taken. No media attached.
- Minor plan-prose note: Phase 1 header `Covers` omits FR-6/AC-6 (covered by P1.T3); no code impact.

## Follow-ups

- none

## Rollback

```bash
# Squash commit
git revert --no-edit <squash-commit>
```

No migrations, feature flags, or data changes — reverting the squash fully removes the cameos and restores the 404 medallion.

## Summary

Adds a deterministic Q&A panel to the hero pixel companion: clicking the hero
companion now opens an anchored, accessible dialog that answers questions
(projects, blog, skills, about, contact, greetings) from the site's existing
live Convex queries using a pure weighted-phrase matcher, with time-of-day
greeting seed, suggestion chips, a `thinking…` pending state, and the locked
fallback copy for unmatched questions. No LLM, no new dependencies, no
persistence; the lost bubble, footer cameo, and palette behavior are
untouched.

## Track

- **ID:** `20261212-add-deterministic-qa-panel`
- **Type:** `feature`
- **Spec:** [`conductor/archive/20261212-add-deterministic-qa-panel/spec.md`](conductor/archive/20261212-add-deterministic-qa-panel/spec.md)
- **Plan:** [`conductor/archive/20261212-add-deterministic-qa-panel/plan.md`](conductor/archive/20261212-add-deterministic-qa-panel/plan.md)
- **Review:** [`conductor/archive/20261212-add-deterministic-qa-panel/review.md`](conductor/archive/20261212-add-deterministic-qa-panel/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Deterministic matcher and answer builders | Pure `companion-qa.ts` matcher/builders + unit tests | verified | `a440fdf` | Locked FR-5 fallback copy; capped 3 lines / 3 links |
| 2: Chat panel UI and hero wiring | Anchored dialog panel, hero activation, lazy live queries | verified | `9e4fd13` | `PixelCompanion.css` in Touches but unchanged (panel has its own CSS) |
| R1: Review Fixes | Resolve F1–F4 | verified | `1b253ad` | Resume href → `/about`; word-boundary matching; single-sourced greeting |

## Requirements

- [x] `FR-1` — Hero activation opens anchored accessible dialog; Esc/close/focus-return; session-only history (tests: `PixelCompanion.test.tsx`, `CompanionChatPanel.test.tsx`)
- [x] `FR-2` — Deterministic normalized weighted-phrase matcher with fixed tie-breaks and project drill-down (tests: `companion-qa.test.ts`)
- [x] `FR-3` — Answers built from live site data with ≤3 lines and ≤3 link chips (tests: `companion-qa.test.ts`, panel tests)
- [x] `FR-4` — Suggestion chips submit as questions; thinking state; polite live region (tests: `CompanionChatPanel.test.tsx`)
- [x] `FR-5` — Locked fallback copy with chips re-shown (tests: `companion-qa.test.ts`)
- [x] `FR-6` — Empty-collection one-liners, never a crash (tests: `companion-qa.test.ts`)
- [x] `FR-7` — Lost bubble, footer cameo, palettes untouched (tests: unmodified sections of `PixelCompanion.test.tsx`)
- [x] `FR-8` — Unit + component tests for matcher, builders, panel, and hero wiring
- [x] `NFR-1` — No new dependencies, storage, or external/LLM calls
- [x] `NFR-2` — Panel loads data lazily on open; hero renders without panel data
- [x] `NFR-3` — Pure matcher/builders unit-tested with injected snapshots/clock
- [x] `NFR-4` — Reduced-motion-safe panel transitions
- [x] `AC-1` … `AC-8` — all verified in `verification/integrated.md`

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261212-add-deterministic-qa-panel/verification/integrated.md` |
| lint | `pnpm lint` | pass (21 pre-existing warnings in untouched files) | same |
| format | `pnpm format:check` | pass | same |
| test | `pnpm test` | pass (68 files / 505 tests after R1) | `verification/phase-R1.md` |
| build | `pnpm build` | pass | same |

## Media

Not captured: this worktree has no `VITE_CONVEX_URL` environment configured, so the dev server returns 500 at SSR and the panel cannot be rendered for a screenshot. The panel UI is covered by `CompanionChatPanel.test.tsx` instead.

## Review

- **Verdict:** `PASS`
- **Rounds:** 2
- **Fixed:** 4 findings (1 High, 1 Medium, 2 Low) in Phase R1
- **Accepted/deferred:** 0 (see `review.md`)

## Deviations and risks

- `PixelCompanion.css` was listed in Phase 2 Touches but is unchanged: panel anchoring lives in the new `CompanionChatPanel.css`, keeping hero/lost CSS byte-identical.
- Slug drill-down matches title, full slug phrase, and slug segments of length ≥ 4 (longest match wins); generic short segments like `cms`/`app` do not trigger drill-down.
- Panel tests mock `convex/_generated/api` with stable string refs (test-only; production uses real refs).

## Follow-ups

- none

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No migrations, feature flags, or data changes: rollback is a pure code revert.

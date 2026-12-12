# Phase 3 Verification — RM-20 Hygiene + Coverage Ratchet

Track: `20261212-add-pure-logic-tests` · Phase 3 of 3
Branch: `chore/20261212-add-pure-logic-tests` (phase base `28f1ace`)
Worktree: `C:\Users\Ansyar\.t3\worktrees\portofolio-v2\t3-9a7eb9ac-74730eeeda44fbb6`

Covers spec FR-5 / FR-7 and AC-5 / AC-7.

## P3.T1.1 — Dead test deleted (FR-5)

`convex/__tests__/helpers.test.ts` deleted (`git rm`; commit `b0b4f16`).
The file defined a local copy of a reading-time helper and tested only
itself — zero production code under test.

### Import-search proof

Repo-wide search (ripgrep via the grep tool) before deletion:

- Pattern `helpers\.test|from\s+["'][^"']*helpers["']|require\([^)]*helpers`:
  12 matches, **all in documentation** — this track's `spec.md` (5) and
  `plan.md` (2), `conductor/roadmap.md` (1), and archived track
  `20261025-harden-public-convex-functions` docs (4). No source or test
  file imports it.
- Pattern `calculateReadingTime`: the production copy lives in
  `convex/blog.ts` (definition + 2 call sites, never imported from the
  test file) plus a comment in `convex/lib/markdown.ts` and one archived
  verification note.

Nothing imported the deleted file; no replacement test was needed because
the production helper's behaviour is covered through the blog mutations
that call it.

## P3.T2.1 — Freshness tests deterministic (`setSystemTime`)

`convex/__tests__/dashboard.freshness.test.ts`, `dashboard.getFreshnessSummary`
describe block:

- `beforeEach` now calls `installFakeTimers(NOW)` (the shared helper, which
  calls `vi.useFakeTimers()` then `vi.setSystemTime(NOW)`,
  `NOW = 1_800_000_000_000`), freezing handler-side `Date.now()` at a fixed
  instant regardless of run date. `afterEach` calls `restoreRealTimers()`
  before `vi.unstubAllEnvs()`.
- All six wall-clock reads removed: `const now = Date.now()` → `NOW`;
  four `const past = Date.now() - 1000 * MS_PER_DAY` → `NOW - …`;
  `publishedAt: Date.now()` → `publishedAt: NOW`.
- The oldest-stale-post age assertion, previously a `249…251` range that
  tolerated wall-clock drift, is now exact: `expect(ages[0]).toBe(250)`.
  The pure-library describes already used the fixed `NOW` and are unchanged.

## P3.T2.2 — Shared fake-timer helper (commit `76d2bdb`)

New `vitest.fake-timers.ts` (repo root, per plan touches):

- `installFakeTimers(now?)` — `vi.useFakeTimers()`, plus
  `vi.setSystemTime(now)` when an instant is given.
- `restoreRealTimers()` — clears pending fake timers (guarded by
  `vi.isFakeTimers()`, so unconditional `afterEach` use is safe in suites
  that opt in per test), then `vi.useRealTimers()`. This is the spec's
  timer-leakage edge case: fake timers cannot fire after teardown or leak
  into a later suite in the same worker.

### Helper adoption list

Adopted only where timer setup was genuinely duplicated (multi-site or
multi-line patterns), per the brief's surgical-adoption rule:

| File | Adoption |
| --- | --- |
| `convex/__tests__/dashboard.freshness.test.ts` | New setup: install at `NOW` in `beforeEach`, restore in `afterEach` (P3.T2.1). |
| `convex/__tests__/newsletter.subscribe.identity.test.ts` | `vi.useFakeTimers()` → `installFakeTimers()`; `vi.useRealTimers()` → `restoreRealTimers()` (env stubbing untouched). |
| `convex/__tests__/newsletter.subscribe.http.test.ts` | Same pair replacement. |
| `convex/__tests__/contact.http.test.ts` | Same pair in both describes (2 sites); `vi.clearAllTimers(); vi.useRealTimers();` collapses to `restoreRealTimers()` (helper clears pending timers first — the scheduled-notification teardown the comments describe). |
| `src/components/features/home/__tests__/PixelCompanion.test.tsx` | The suite's clearest duplication: the two-line `vi.useFakeTimers(); vi.setSystemTime(…)` pair repeated at 15 sites (8× `localTimeAtHour(9)`, 2× `localTimeAtHour(hour)`, 5× fixed `Date`s) → single `installFakeTimers(…)` calls; 1 lone `useFakeTimers()` → `installFakeTimers()`; 3 `vi.useRealTimers()` → `restoreRealTimers()`. The local `advanceTime` act-wrapper is retained (React `act()` is environment-specific and stays in the component suite). |

Deviations (files outside the plan's touches list, recorded per brief):
`convex/__tests__/contact.http.test.ts`,
`convex/__tests__/newsletter.subscribe.http.test.ts`,
`convex/__tests__/newsletter.subscribe.identity.test.ts`, and
`src/components/features/home/__tests__/PixelCompanion.test.tsx` — adopted
the shared helper in place of literally duplicated setup, as above.

Surveyed but deliberately **not** adopted: `typing-effect.test.tsx`,
`TerminalSession.test.tsx`, `footer.test.tsx`, `blog-content.test.tsx`.
Those suites use a single per-test `vi.useFakeTimers()` line (no repeated
multi-line setup and no `setSystemTime` pair), so swapping the call would
be one-for-one churn plus an import, not deduplication. Their local
act-wrapped `advance` helpers are React-specific and likewise retained.

No FR-6 production bug was exposed by these changes; all changes in this
phase are test-only plus the coverage config. No production file was
modified, so no regression test was required.

## P3.T3.1 — Coverage ratchet (FR-7 / AC-7, commit `0a6904b`)

Measured with `pnpm test:coverage` after Phases 1–3 (79 files, 679 tests,
all passing; identical actuals on two consecutive runs):

| Metric | Previous floor | Measured actuals | New floor |
| --- | --- | --- | --- |
| Lines | 55 | 61.79% (2153/3484) | 59 |
| Functions | 42 | 49.73% (471/947) | 47 |

Ratchet discipline (AC-7): new thresholds are strictly above the old
55 / 42, at or below actuals, and sit ~2.7 points below actuals for
headroom. `vite.config.ts` comment updated with the new measured baseline
(`61.79% / 49.73% after 20261212-add-pure-logic-tests (2026-12-12)`),
preserving the never-lower-the-floor guidance.

## Verification

Exact chain from the brief, run in the worktree after all edits:

```
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:coverage
```

Result: **pass**.

- `pnpm type-check` — clean (`tsc --noEmit`, no diagnostics).
- `pnpm lint` / `pnpm format:check` — exit 0; 21 pre-existing warnings in
  untouched files (`noArrayIndexKey`, `noNonNullAssertion`,
  `useOptionalChain`) plus the known `biome.json` schema-version info.
  A targeted `biome check` over the six touched/created files reports no
  diagnostics.
- `pnpm test` — 79 files, 679 tests, all passed.
- `pnpm test:coverage` — 79 files, 679 tests, all passed; lines 61.79%,
  functions 49.73%, above the new 59 / 47 thresholds.

Targeted pre-check of the five adopted suites also passed (70 tests),
including the exact age-250 assertion under the frozen clock.

## Commits

- `test(convex): remove dead helpers.test.ts (RM-20)`
- `test: shared fake-timer helper and deterministic freshness tests`
- `chore(coverage): ratchet floor to 59 lines / 47 functions`
- `docs(verification): Phase 3 evidence — RM-20 hygiene + coverage ratchet` (this file)

## Primary verification

- Independent primary run: `pnpm type-check && pnpm lint &&
  pnpm format:check && pnpm test:coverage` → all exit 0 (type-check clean;
  lint/format 21 pre-existing warnings + 1 info, none in touched files;
  79 files / 679 tests passed; coverage lines 61.79%, functions 49.73% —
  matching the subagent's measured actuals exactly, above the new 59/47
  thresholds).
- `phase_guard.py --phase 3` (4 reported commits): `ok: true`, clean tree,
  no state/secret violations, evidence present. `outside_touches` = the
  four recorded helper-adoption deviation files plus parsing artifacts of
  the plan's touches list (`helpers.test.ts` deletion and `vite.config.ts`
  ratchet are authorized by the plan text).
- Diff vs phase base `28f1ace`: exactly 9 files (dead-test deletion, freshness
  determinism, shared helper, 4 adoption deviations, coverage config,
  this evidence file). No production code changed.
- Squash decision: guard `can_squash: true`; history retained unsquashed —
  task-level commits are meaningful and this file references their SHAs.
- AC-7 ratchet verified by primary: 55→59 lines, 42→47 functions, both
  strictly above old floor and ≤ measured actuals with ~2.7pt headroom.

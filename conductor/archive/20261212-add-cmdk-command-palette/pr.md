## Summary

Adds a public Cmd+K / Ctrl+K command palette (Phase 11-lite): a terminal-styled modal dialog for jumping to pages, projects, and published blog posts, with grouped results, AND-token search, full keyboard support, and lazy loading of project/post data on first open. The palette never mounts, triggers, or fetches on admin routes.

## Track

- **ID:** `20261212-add-cmdk-command-palette`
- **Type:** `feat`
- **Spec:** [`conductor/archive/20261212-add-cmdk-command-palette/spec.md`](conductor/archive/20261212-add-cmdk-command-palette/spec.md)
- **Plan:** [`conductor/archive/20261212-add-cmdk-command-palette/plan.md`](conductor/archive/20261212-add-cmdk-command-palette/plan.md)
- **Review:** [`conductor/archive/20261212-add-cmdk-command-palette/review.md`](conductor/archive/20261212-add-cmdk-command-palette/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Palette Core | Pure matcher + entries, shared nav destinations | verified | `925555d` | `NAV_DESTINATIONS` extracted to `src/lib/nav-destinations.ts`; matcher/entries pure and unit-tested (38 tests) |
| 2: Palette UI, Shortcut, Mounting | Dialog UI, desktop+mobile triggers, root mounting, lazy Convex data | verified | `20dec09` | Data layer uses object-form `useQuery_experimental` so load errors render inside the dialog with Pages working and retry-on-reopen |
| 3: Integration Verification | Full gates green, manual walks, PROGRESS updated | verified | `c6ca282` | Walks evidenced by tests + inspection; live-browser smoke added during review (see Review) |

## Requirements

- [x] `FR-1` — Palette opens via Cmd+K/Ctrl+K and header buttons (desktop + mobile); never mounted on admin routes (tests: `src/components/command-palette/__tests__/command-palette.test.tsx`, `src/components/Header.tsx`)
- [x] `FR-2` — Typing-guard: shortcut ignored while typing in input/textarea/select/contentEditable (except the palette's own input); Escape closes (tests: command-palette.test.tsx)
- [x] `FR-3` — Grouped Pages / Projects / Blog posts from visible projects and published, non-future posts only (tests: `entries.test.ts`, `convex/projects.ts`, `convex/blog.ts` server filters)
- [x] `FR-4` — AND-token, case-insensitive matching mirroring blog search tokenization (tests: `matcher.test.ts`, `entries.test.ts`)
- [x] `FR-5` — Empty query lists pages only; no-results names the query and the next action (tests: command-palette.test.tsx)
- [x] `FR-6` — Enter/click navigate via router and close; visible active entry; keyboard/mouse parity (tests: command-palette.test.tsx)
- [x] `FR-7` — Lazy load on first open, session-cached; Pages searchable during load; load failure keeps Pages working with retry-on-reopen (tests: command-palette.test.tsx)
- [x] `FR-8` — Accessible modal dialog: labelled combobox, listbox/option semantics, focus trap + restore, close on route change (tests: command-palette.test.tsx; live-browser verified)
- [x] `NFR-1` — Terminal-register microcopy; ≥44px targets; visible non-colour-only active state; reduced-motion safe
- [x] `NFR-2` — No new queries firing before first open; list queries reused as-is
- [x] `NFR-3` — No schema, dependency, or env changes
- [x] `NFR-4` — Fact-plus-next-action error/no-results copy
- [x] `AC-1`..`AC-9` — covered by the tests and evidence above (see `verification/phase-*.md`)

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| unit | `pnpm exec vitest run src/components/command-palette/__tests__/` | pass (64 tests) | `conductor/archive/20261212-add-cmdk-command-palette/verification/review-fix-1.md` |
| coverage | `pnpm test:coverage` | pass — 59.45% lines / 46.86% functions (floors 40/30); 558 tests | `conductor/archive/20261212-add-cmdk-command-palette/verification/phase-3.md` |
| type | `pnpm type-check` | pass (clean) | phase-3.md |
| lint | `pnpm lint` | pass — 0 errors, 21 pre-existing warnings (unchanged baseline) | phase-3.md |
| format | `pnpm format:check` | pass (same baseline) | phase-3.md |
| build | `pnpm build` | pass (pre-existing warnings only) | phase-3.md |
| live smoke | T3 preview vs `pnpm dev` (real Convex data) | pass — open/Tab cycle/filter/Enter/Escape/backdrop-close focus restore | review.md round 2 notes |

## Media

![Command palette open on the home page, query "ski" filtering to the Skills page and the Portfolio v2 project](.conductor/media/20261212-add-cmdk-command-palette/palette-open.png) — captured live at `5546d00` against `pnpm dev` with real Convex data.

## Review

- **Verdict:** PASS WITH FINDINGS (round 2 re-review)
- **Rounds:** 2 (round 1 BLOCK — F1/F2 High focus-trap defects; fixed in `4fe2dfc` + `5546d00` and live-verified; round 2 confirms all High/Medium fixed, no regressions)
- **Fixed:** F1–F6, F10, F11 (+ F2 focus-restore found by live smoke)
- **Accepted/deferred:** F7 (file split — [#39](https://github.com/mansyar/portofolio-v2/issues/39)), F8 (`useQuery_experimental` first use — [#40](https://github.com/mansyar/portofolio-v2/issues/40)), F9 (inert fallback dev warning — [#41](https://github.com/mansyar/portofolio-v2/issues/41))

## Deviations and risks

- Object-form `useQuery_experimental` (first use in the codebase) instead of positional `useQuery` + error boundary: required so load errors render inside the dialog with Pages working and retry-on-reopen. Semantics verified against installed convex@1.51.2; upgrade churn risk tracked (F8).
- Provider + dialog kept in one `CommandPalette.tsx` (~410 lines) to stay within phase Touches; extraction tracked (F7).
- Provider wraps the layout div in `__root.tsx` so it is a context ancestor of `Header`; hook has an inert fallback outside a provider (F9).
- Plan verification text used nonexistent `pnpm typecheck`; the real script `pnpm type-check` was run everywhere.
- Manual walks in Phase 3 were tests + inspection (no E2E tooling in this repo by design); a live-browser smoke was run during review and caught one focus-restore defect, now fixed. Mobile-viewport and light/dark live screenshots were not captured.

## Follow-ups

- F7: split `CommandPalette.tsx` (provider/dialog/query wiring) — [#39](https://github.com/mansyar/portofolio-v2/issues/39)
- F8: wrap `useQuery_experimental` calls in one helper / note in convex-upgrade checklist — [#40](https://github.com/mansyar/portofolio-v2/issues/40)
- F9: dev-only warning when inert `useCommandPalette` fallback `open()` is invoked — [#41](https://github.com/mansyar/portofolio-v2/issues/41)
- Residual F6 presentational evidence: capture 360px mobile trigger + light/dark palette screenshots if desired (reviewer judged acceptable follow-up, not a blocker)

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No schema, dependency, or data changes — reverting the squash commit fully removes the palette. `docs/PROGRESS.md` Phase 11-lite marking reverts with it.

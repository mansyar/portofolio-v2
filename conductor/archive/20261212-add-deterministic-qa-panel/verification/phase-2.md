# Phase 2 Verification — Chat panel UI and hero wiring

- Track: 20261212-add-deterministic-qa-panel — Add deterministic Q&A panel to pixel companion
- Phase: 2 — Chat panel UI and hero wiring
- Date: 2026-12-12
- Branch: `t3/add-deterministic-qa-panel`
- Base commit: `c8596d65b7238ad297439ecb7c43e4cfa157d312`
- Head commit (at verification): `eb1a1ca` (evidence commit follows)
- Result: **verified**

## Summary

P2.T1 added `CompanionChatPanel` — an anchored overlay `role="dialog"` panel
(`$ ask-the-robot`) with user/robot bubbles, suggestion chips on open and after
fallback answers, a `thinking…` pending bubble, empty-submit guarding via
Phase 1's `isEmptyQuestion`, session-only history that unmounts on close, and a
reduced-motion-safe entrance. P2.T2 wired the hero companion to toggle the panel
(`aria-expanded`/`aria-controls`, arrival-greeting seed from the now-exported
`arrivalGreeting` helper, focus return to the trigger) and lazily load the six
live Convex queries with non-suspense `useQuery` only while the panel is open.
Lost-variant bubble behavior, the footer cameo, palettes, and the CSS timelines
are untouched. P2.T3 added 13 panel tests and revised the hero cases in
`PixelCompanion.test.tsx` to panel expectations (lost/footer/palette cases
unmodified).

## Commits

| Task | Commit | Message |
|------|--------|---------|
| P2.T1 | `b040cd5` | feat(home): add deterministic Q&A chat panel component |
| P2.T2 | `ec16740` | feat(home): open Q&A panel from hero companion |
| P2.T3 | `eb1a1ca` | test(home): cover companion chat panel and hero wiring |

## Commands

Exact verification command from the brief, run synchronously in the foreground:

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`

| Layer | Command | Exit | Summary |
|-------|---------|------|---------|
| type-check | `pnpm type-check` (`tsc --noEmit`) | 0 | No errors |
| lint | `pnpm lint` (`biome check .`) | 0 | 21 pre-existing warnings in untouched files (array-index keys, non-null assertions, optional-chain hints) + 1 pre-existing biome schema info; no diagnostics in touched files |
| format | `pnpm format:check` (`biome check .`) | 0 | Same 21 pre-existing warnings; touched files formatted clean |
| test | `pnpm test` (`vitest run`) | 0 | 68 files, 497 tests passed (Phase 1 baseline 67 files / 484 tests; net +13 — 13 new panel tests, hero bubble cases replaced by panel cases) |
| build | `pnpm build` (`vite build`) | 0 | Client + SSR + Nitro built successfully; pre-existing route-file and chunk-size warnings only |

Overall command exit code: 0.

## Acceptance criteria

| ID | Criterion (abbreviated) | Evidence | Status |
|----|-------------------------|----------|--------|
| AC-1 | Hero activation opens the panel seeded with the arrival greeting at the mocked morning hour; input focused | `PixelCompanion.test.tsx` "opens panel seeded by arrival greeting (mocked 9am)…" asserts the `$ ask-the-robot` dialog contains `morning, human.` and the `Ask a question` input has focus; reseed test advances 4h and expects only `afternoon, human.` on reopen | Pass |
| AC-5 | Escape/close dismisses, focus returns to the hero trigger, reopen resets to seed + chips with no stale history | Hero tests "closes on Escape…", "toggles…returns focus", "resets the conversation on reopen" (no residual user bubbles, no `thinking…`, empty draft); panel tests "closes on Escape and on the close button", seed-chip assertions | Pass |
| AC-6 | Lost bubble, footer cameo, and palettes unchanged | Lost/footer/palette sections of `PixelCompanion.test.tsx` unmodified and passing; `git diff` on `PixelCompanion.tsx` shows the lost speech path, seasonal palettes, and footer dispatch untouched (hero branch returns before them) | Pass |
| AC-7 | Empty-data one-liners render when settled; `thinking…` shows while pending | Panel test "renders the settled-empty one-liners…" (projects/skills/about/blog/contact) against settled-empty mocked queries; "shows thinking… while the relevant query is pending, then resolves in place" asserts the pending bubble and its in-place resolution (no premature empty answers from `undefined` fields) | Pass |
| AC-8 | Full verification incl. build green | Commands table above: type-check, lint, format:check, test (497/497), build all exit 0 on the exact brief command | Pass |

FR coverage: FR-1 (panel lifecycle: dialog role/label, programmatic input
autofocus, Esc/close focus return, unmount-on-close reset), FR-3 live half
(panel lazily loads all six queries only while open; "lazily queries live data
on mount via non-suspense useQuery" panel test), FR-4 (bubbles in submission
order inside a polite live log, ≤3 lines then ≤3 link chips via Phase 1
builders, chips submit as questions, pending `thinking…`), FR-7 (lost/footer/
palette non-regression).

## Evidence paths

- `src/components/features/home/CompanionChatPanel.tsx` (P2.T1)
- `src/components/features/home/CompanionChatPanel.css` (P2.T1)
- `src/components/features/home/PixelCompanion.tsx` (P2.T2 wiring; `arrivalGreeting` exported)
- `src/components/features/home/__tests__/CompanionChatPanel.test.tsx` (13 tests)
- `src/components/features/home/__tests__/PixelCompanion.test.tsx` (hero cases revised; lost/footer/palette unmodified)
- This file: `conductor/tracks/20261212-add-deterministic-qa-panel/verification/phase-2.md`

## Deviations

1. `src/components/features/home/PixelCompanion.css` (listed in phase Touches)
   needed no change: panel anchoring/positioning lives entirely in the new
   `CompanionChatPanel.css`, so the hero sprite timelines and the lost bubble
   styles remain byte-identical. No behavior difference.
2. The greeting seed is the hero-owned `panelSeed` state (set from the exported
   `arrivalGreeting(Date.now())` on each open) passed as the panel's `seed`
   prop — the single-source-of-truth reuse the brief preferred. No mirrored
   copy was introduced in the panel.
3. `CompanionChatPanel` carries one `biome-ignore lint/correctness/useExhaustiveDependencies`
   suppression on the scroll effect: the six query results are intentional
   content triggers (answers derive from the snapshot at render time, so the
   scroll must re-run when any query settles). Same pattern as
   `src/components/ui/typing-effect.tsx`.
4. Panel tests mock `convex/_generated/api` with stable string refs: the real
   generated refs are opaque proxies that throw on stringification and are not
   identity-stable map keys. Test-only change; production code uses the real
   `api` refs.

## Notes

- Suggestion chips appear only on the seed greeting and after a settled
  fallback answer; a settled non-fallback answer hides them again (chip tests
  assert both directions).
- Fallback answers stay in the `thinking…` state while `featuredProjects` is
  pending, so a title-only drill-down cannot prematurely settle to the fallback
  line before project titles load.
- Empty/whitespace submits append no bubble and keep the draft (panel test
  "guards empty submits").
- Link chips render as plain anchors (`/projects/<slug>`, `/blog/<slug>`,
  `mailto:`, socials, `/resume`), avoiding typed-route casts in the panel.
- `pnpm lint` / `pnpm format:check` exit 0 with 21 pre-existing warnings in
  files outside this phase's Touches (unchanged from the Phase 1 baseline);
  touched files are diagnostic-free.

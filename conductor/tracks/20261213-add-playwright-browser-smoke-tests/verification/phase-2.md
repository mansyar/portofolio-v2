# Phase 2 Verification — Public surface + palette smoke coverage

- Track: `20261213-add-playwright-browser-smoke-tests` — Add minimal Playwright browser smoke tests
- Phase: 2 — Public surface + palette smoke coverage
- Date: 2026-12-14
- Branch: `feat/20261213-add-playwright-browser-smoke-tests`
- Base commit: `b2e50b201841532c105a5a34aa8faf628f8fd91a`
- Head commits (phase task commits, before this evidence commit):
  - `88af912` test(e2e): add public page structural smoke specs
  - `eeb7f31` test(e2e): add header navigation smoke spec
  - `ef529ae` test(e2e): add command palette keyboard smoke spec
- Result: **blocked** — implementation complete, but the phase verification
  command (`pnpm test:e2e`) is outside this agent's shell allowlist and was
  NOT RUN by this agent. It is pending the primary agent's run; this report
  will be finalized (result/status updated) after that run. Do not treat this
  phase as verified until then.

## What was implemented

- `e2e/public-pages.spec.ts` (P2.T1, FR-2): one test per public page
  (`/`, `/about`, `/projects`, `/blog`). Each asserts the URL path, the `main`
  landmark, and the page's level-1 heading — structural markers only, no
  project/post/profile data-content assertions. The home test preserves the
  Phase 1 smoke assertions unchanged (main landmark, h1
  `/Muhammad Ansyar Rafi Putra/`, header "Projects" link) after
  `e2e/smoke.spec.ts` was deleted (its deletion, already present in the
  working tree from the primary, is staged in commit `88af912`). The About
  h1 assertion accepts either rendered form of the profile heading
  (`/Muhammad Ansyar Rafi Putra|Full Name/` — the name with data, the
  `ProfileSection` fallback without), since only the structural marker is
  being proven.
- `e2e/navigation.spec.ts` (P2.T2, FR-3): from `/`, clicks the desktop
  header "Projects" link (scoped to `header`, exact name), asserts URL
  `/projects` plus main/h1 visibility; returns home via the header brand
  link (`ansyar.dev`); clicks header "Blog" (exact), asserts URL `/blog`
  plus main/h1 visibility.
- `e2e/command-palette.spec.ts` (P2.T3, FR-4): single keyboard-flow test —
  opens the palette with `Control+k` via an `expect.poll` helper that
  re-presses only while the dialog is still hidden (bounded at 10s, no
  sleeps; the pre-press visibility check prevents a second press from
  toggling an open dialog closed before hydration completes), asserts the
  `dialog` role and the focused `combobox` ("Search pages, projects,
  posts"), fills `about` (matches only the About static page entry among
  pages; pages group first in `entries.ts`, and the active index resets to
  0 on query change, so About is deterministically the active entry),
  asserts the `About` option is visible, presses Enter, asserts URL
  `/about`, dialog hidden, and About main/h1 visible; then reopens with the
  same poll pattern, presses Escape, and asserts the dialog is hidden.
- No changes to `playwright.config.ts` or any `src/` file.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` passes, including the three new `e2e/*.spec.ts` files under strict + `noUnusedLocals` |
| static | `pnpm lint` | 0 | Biome: 21 pre-existing warnings + 1 info (biome.json schema-version notice) across the repo; no findings in `e2e/` files; 239 files checked |
| format | `pnpm format:check` | 0 | Same Biome check; no findings in `e2e/` files |
| audit | grep for `waitForTimeout` in `e2e/` | 0 | No matches — specs rely solely on auto-waiting assertions and the bounded `expect.poll` open helper |
| e2e (phase verification) | `pnpm test:e2e` | NOT RUN | Outside this agent's shell allowlist (denied by design); pending primary-agent run. This step is the blocker for `verified`. |

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-2 | Public-page specs assert structural markers only | `e2e/public-pages.spec.ts`: URL + `main` + h1 per page; no data-content assertions; type-check/lint/format exit 0. Browser pass pending primary `pnpm test:e2e` run | blocked (pending primary run) |
| AC-3 | Header navigation reaches Projects and Blog | `e2e/navigation.spec.ts`: header-scoped exact-name clicks to `/projects` and `/blog` with URL/main/h1 assertions. Browser pass pending primary run | blocked (pending primary run) |
| AC-4 | Cmd+K palette flow works by keyboard | `e2e/command-palette.spec.ts`: Control+k open (poll-retry, no sleeps), `about` filter to the static About entry, Enter navigates to `/about`, Escape closes. Browser pass pending primary run | blocked (pending primary run) |
| FR-2 | Public page specs | P2.T1 commit `88af912`; grep confirms no `waitForTimeout` in `e2e/` | done (pending browser pass) |
| FR-3 | Header nav spec | P2.T2 commit `eeb7f31` | done (pending browser pass) |
| FR-4 | Cmd+K spec | P2.T3 commit `ef529ae` | done (pending browser pass) |
| NFR-1 | Deterministic, no sleeps | Auto-waiting Playwright assertions only; `retries: 0` from Phase 1 harness; no `waitForTimeout` anywhere in `e2e/`; palette open uses `expect.poll` re-press guarded by a visibility check | done (pending browser pass) |

## Evidence paths

- This report: `conductor/tracks/20261213-add-playwright-browser-smoke-tests/verification/phase-2.md`
- Specs under test: `e2e/public-pages.spec.ts`, `e2e/navigation.spec.ts`,
  `e2e/command-palette.spec.ts` (and the staged deletion of
  `e2e/smoke.spec.ts`, commit `88af912`)
- Pending: primary-agent `pnpm test:e2e` run — to be recorded here (exit code
  and per-spec pass/fail lines) when this evidence is finalized.

## Deviations

- None. No files outside `Touches` were modified; `playwright.config.ts` and
  all `src/` files are untouched. The pre-existing working-tree deletion of
  `e2e/smoke.spec.ts` (made by the primary before handoff) was staged with
  the P2.T1 commit as instructed.

## Notes

- The phase verification command `pnpm test:e2e` was NOT RUN by this agent:
  it is outside the phase-executor shell allowlist by design. The primary
  agent runs it and re-invokes this agent to finalize this evidence file
  (update result to verified/failed, record the run's exit code and summary,
  flip AC statuses) — mirroring the Phase 1 flow.
- Palette query choice: `about` was verified against `entries.ts` —
  `PAGE_ENTRIES` are the seven nav pages first (nav order), projects and
  posts follow, and groups render Pages → Projects → Blog posts. Among
  pages, only About matches `about` (title + `about`/`profile`/`bio`/
  `introduction`/`who am i` keywords), so About is the first flat entry and
  therefore active after the query change resets the active index to 0.
  Mouse hover cannot steal the active index because Playwright does not move
  the pointer over the options during `fill`/`keyboard.press`.
- The About h1 regex (`/Muhammad Ansyar Rafi Putra|Full Name/`) is
  deliberate: `ProfileSection` renders `profile.fullName` when data loads
  and the literal fallback `Full Name` otherwise, so a single-name assertion
  would couple the smoke test to backend data. The structural claim (an h1
  rendered inside `main` on `/about`) holds either way.
- Lint/format output includes only pre-existing warnings (e.g.
  `noArrayIndexKey`, `useOptionalChain`, `noNonNullAssertion` in untouched
  files) and a Biome schema-version info notice; no new warnings from this
  phase's files.

## Fix round 1 (2026-12-14)

The primary agent ran the phase verification command `pnpm test:e2e`:
**4 passed, 2 failed**. Both failures were the same spec bug, not app bugs:

- `e2e/public-pages.spec.ts:39` (blog test): expected URL pattern
  `/\/blog\/?$/` but received `http://127.0.0.1:43173/blog?page=1` — the blog
  index appends the `?page=1` search-param default, so the anchored pattern
  never matched. The page itself rendered correctly (h1 "Blog" visible in the
  error snapshot). Error context:
  `test-results/public-pages-blog-page-loads-with-structural-markers-chromium/`
- `e2e/navigation.spec.ts:20`: identical failure at the Blog URL assertion.
  Error context:
  `test-results/navigation-header-navigation-reaches-projects-and-blog-chromium/`

Fix (commit `b8767c8`): in both files the blog URL pattern is now
`/\/blog\/?(?:\?.*)?$/`, tolerating the query string while still excluding
`/blog/<slug>` routes, with a one-line comment noting the `?page=1` default.
No other assertion or file changed. The four passing tests (home, about,
projects, command palette) were unaffected and needed no change.

Allowed gates re-run after the fix by this agent: `pnpm type-check` exit 0,
`pnpm lint` exit 0 (21 pre-existing warnings + 1 info, none in `e2e/`),
`pnpm format:check` exit 0. `pnpm test:e2e` was NOT re-run by this agent
(allowlist-denied); the primary re-runs it. Result therefore stays
**blocked** pending the primary re-run (expected: 6 passed, exit 0), after
which this evidence is finalized.

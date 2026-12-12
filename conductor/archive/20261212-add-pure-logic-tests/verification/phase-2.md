# Phase 2 Verification — Heading IDs, Nav Destinations & Hooks Tests

Track: `20261212-add-pure-logic-tests` · Phase 2 of 3
Branch: `chore/20261212-add-pure-logic-tests` (phase base `8656e17`)
Worktree: `C:\Users\Ansyar\.t3\worktrees\portofolio-v2\t3-9a7eb9ac-74730eeeda44fbb6`

## Deliverables

- `src/lib/__tests__/heading-ids.test.ts` (12 tests) — pins `addHeadingIds`:
  h2/h3 ids in document order; lowercased slugs with punctuation removed,
  whitespace collapsed to single hyphens, hyphens/underscores/digits kept;
  nested markup contributes its text; a pre-existing id is overwritten; h1/h4
  and heading-free/empty input pass through unchanged; and (regression, see
  FR-6 below) repeated or colliding headings get unique suffixed ids.
- `src/lib/__tests__/nav-destinations.test.ts` (6 tests) — pins
  `NAV_DESTINATIONS` exactly: the seven entries in order (Home `/`, About
  `/about`, Skills `/skills`, Projects `/projects`, Blog `/blog`, Uses
  `/uses`, Contact `/contact`), length 7, first/last entries, unique names
  and paths, root-relative paths with no trailing slash, and each entry
  carrying exactly `{ name, path }`.
- `src/hooks/__tests__/use-media-query.test.ts` (7 tests) — replaces the
  global setup `matchMedia` stub per test with a controllable stub: initial
  true/false snapshots, the exact query forwarded, change events flipping
  the value both ways, listener removal on unmount, query switching moving
  subscription and snapshot, independent queries per hook instance, and the
  `false` server snapshot under `renderToString`.
- `src/hooks/__tests__/use-selection.test.ts` (13 tests) — empty start,
  toggle on/off, insertion order without mutating the previous `Set`,
  `selectAll` (including replacing unknown toggled ids), `clearSelection`,
  `toggleSelectAll` select/clear cycle, `items === undefined` bulk no-ops
  with individual toggles still tracked, empty-items `isAllSelected ===
  false`, and selection retention/flag recomputation across `items` changes.
- `src/hooks/__tests__/useTheme.test.ts` (8 tests) — dark default when the
  `light` class is absent (including with only unrelated classes present),
  initial light when present at mount, observation of only `class` attribute
  changes on `document.documentElement`, light add/remove transitions in
  both directions, observer disconnect on unmount, and independent observers
  per mounted hook. Uses a recording `MutationObserver` double; the real
  jsdom class-change machinery is not relied on.
- `src/hooks/__tests__/use-auth.test.ts` (6 tests) — mocks `convex/react`
  `useConvexAuth` and `@convex-dev/auth/react` `useAuthActions` at the module
  boundary (`vi.hoisted`): loading/unauthenticated, authenticated, and
  unauthenticated-after-load states, independent `isLoading` /
  `isAuthenticated` passthrough, exact `signIn`/`signOut` function identity,
  underlying hook call counts, and rerender reflecting updated auth state.
- `src/hooks/__tests__/use-toast-mutation.test.ts` (12 tests) — mocks
  `convex/react` `useMutation` and `sonner` at the module boundary: mutation
  ref forwarding; non-loading success (result returned, pending cleared,
  `$ <successMessage>` toast, `onSuccess`) with and without a configured
  message and with no options; non-loading errors (configured/default error
  toast with the message as `description`, `onError`, original error
  rethrown; non-Error rejections normalized to `Error` for `onError` while
  the original value is rethrown); and the `toast.promise` loading branch
  driven by deferred promises (exact promise passed through, `$ <loading>`
  text, success/error callbacks returning the pinned texts and clearing
  pending, default texts, `String(err)` fallback for non-Errors, empty
  `loadingMessage` skipping the branch). No timers, sleeps, or live backend
  anywhere: pending states are held with deferred promises and released
  explicitly; no shared fake-timer helper was created (Phase 3 owns that).

## FR-6 fix (the only production change)

`src/lib/heading-ids.ts` — the module doc comment promises unique ids, but
duplicate or slug-colliding headings (`Overview` ×3, or `Hello, World!` vs
`Hello World`) all received the identical id, breaking anchor navigation and
the table of contents. The new suite failed 3 dedup tests against the old
code (ids `['overview','overview','overview']` etc.). Minimal fix: track
emitted ids in a `Set` and suffix repeats (`-1`, `-2`, …, including when a
natural slug already ends in a suffix, e.g. `overview-1-1`). The slug
algorithm itself is unchanged. No other production file was touched.

## Commands run (exact, in the worktree above)

Targeted suites (each `pnpm exec vitest run <file>`), all exit 0:
`heading-ids.test.ts` 12 passed (after the FR-6 fix; 3 dedup tests failed
red before it), `nav-destinations.test.ts` 6 passed,
`use-media-query.test.ts` 7 passed, `use-selection.test.ts` +
`useTheme.test.ts` 21 passed, `use-auth.test.ts` 6 passed,
`use-toast-mutation.test.ts` 12 passed.

### Full verification (briefed chain)

```
pnpm type-check && pnpm lint && pnpm format:check && pnpm test
```

Single chained run, exit 0:

- `pnpm type-check` → `$ tsc --noEmit`, no diagnostics, exit 0.
- `pnpm lint` → `$ biome check .` → `Checked 234 files`, `Found 21
  warnings.`, `Found 1 info.`, exit 0. Identical warning count to the
  Phase 1 baseline; all 21 warnings are pre-existing in untouched files and
  none are in the new test files or `heading-ids.ts`. The 1 info is the
  pre-existing biome.json schema-version notice (2.6.2 vs CLI 2.6.10).
- `pnpm format:check` → same `biome check .` run, `Found 21 warnings.
  Found 1 info.`, exit 0.
- `pnpm test` → `Test Files  80 passed (80)`, `Tests  681 passed (681)`
  (Phase 1 baseline 73 files / 617 tests → +7 files / +64 tests, exactly the
  new suites), exit 0.

Scoped Biome on the 8 changed/added source files also passes after one
style fix in `use-media-query.test.ts` (module-level probe component instead
of an in-test factory, formatter line joins; commit `e966eaf`).

### Second consecutive full-suite run

```
pnpm test
```

→ `Test Files  80 passed (80)`, `Tests  681 passed (681)`, exit 0. Identical
counts on both runs; no flakiness observed.

Retry loop: the only red run was the intended pre-fix dedup failure; after
the FR-6 fix every run above passed with zero retries.

## Notes / findings for the primary

- Deviation (recorded, not fixed here): `TableOfContents.tsx` replicates the
  same slug logic inline with no dedup, outside this phase's `Touches`. With
  duplicate headings its entries still share one id (and one React `key`), so
  TOC links for repeats resolve to the first heading — improved only insofar
  as the rendered article ids are now unique. Recommend a follow-up to share
  the slug/dedup logic between `heading-ids.ts` and `TableOfContents.tsx`
  (and give TOC entries unique keys).
- Deliberately not pinned, no behavior change: slug edge quirks of the
  preserved algorithm (leading/trailing whitespace becomes leading/trailing
  hyphens; non-ASCII letters are stripped). `TableOfContents.tsx` mirrors the
  algorithm exactly, so changing it in one place would desync TOC links from
  heading ids; any slug-algorithm change should land in both together.
- `useTheme`'s SSR branch (`typeof document === "undefined"` → `"dark"`) is
  unreachable under jsdom; the reachable dark-default surface (class absent)
  is pinned instead.
- Phase 3 note: none of the five hooks uses timers, so no fake-timer setup
  was needed inline; the shared helper remains Phase 3's deliverable.
- Commits (code): `c84f7a9` (FR-6 fix + heading suite), `7dbf08d` (nav
  suite), `2f2158f` (media-query suite), `f33f013` (selection + theme
  suites), `d7218f7` (auth suite), `de4cea9` (toast-mutation suite),
  `e966eaf` (biome style fix). This evidence file is committed separately.

## Primary verification

- Independent primary runs: full chain (`pnpm type-check && pnpm lint &&
  pnpm format:check && pnpm test`) → exit 0 (type-check clean; lint/format
  234 files, 21 pre-existing warnings + 1 info, none in new files;
  80 files / 681 tests passed). Second consecutive `pnpm test` → exit 0,
  identical 80/681 (AC-8 determinism evidenced by primary).
- `phase_guard.py --phase 2` (8 reported commits): `ok: true`, clean tree,
  no state/secret violations, evidence present. `outside_touches` =
  `src/lib/heading-ids.ts` — the documented FR-6 fix (unique-id suffixing;
  slug algorithm unchanged; regression tests red before, green after).
- Diff vs phase base `8656e17`: exactly the 9 authorized files (7 new test
  suites, `src/lib/heading-ids.ts`, this evidence file).
- Squash decision: guard `can_squash: true`; history retained unsquashed —
  task-level commits are meaningful and this file references their SHAs.
- Findings carried forward: `TableOfContents.tsx` replicates slug logic
  without dedup (outside Touches; follow-up recommended); slug edge quirks
  deliberately unpinned (shared-algorithm desync risk).

# Phase 1 Verification — Matching and entry core

Track: `20261212-add-cmdk-command-palette`
Phase: 1 — Matching and entry core (pure, fully unit-tested)
Base: `687ae1d01d091b58b93cf8d2183178f1ac4bd964`
Branch: `feat/20261212-add-cmdk-command-palette`

## Tasks

| Task | Status | Summary |
| --- | --- | --- |
| P1.T1 | done | Extracted `NAV_DESTINATIONS` (and its `NavDestination` type) from `src/components/Header.tsx` into `src/lib/nav-destinations.ts`. Header imports the shared constant; desktop row and `MobileNav` behaviour unchanged. `src/components/layout/MobileNav.tsx` untouched (its structurally identical `NavDestination` type remains compatible). |
| P1.T2 | done | `src/components/command-palette/matcher.ts`: `tokenize(query)` mirrors RM-6 in `convex/blog.ts` (trim, lowercase, split on `\s+`, drop empties); `matchesEntry(tokens, haystack)` requires every token as a case-insensitive substring (AND, order-independent, repeated tokens harmless, empty token list matches). |
| P1.T3 | done | `src/components/command-palette/entries.ts`: `PAGE_ENTRIES` derived from `NAV_DESTINATIONS` with per-page palette keywords; `projectToEntry`/`buildProjectEntries` (`/projects/$slug`, excerpt from `shortDescription`, keywords from `techStack`) and `postToEntry`/`buildPostEntries` (`/blog/$slug`, excerpt) mapping the `listVisible`/`listPublished` shapes; `filterEntries` (empty/whitespace query lists only pages) and `groupEntries` (Pages / Projects / Blog posts, empty groups omitted). Haystacks are lowercased `\n`-joined title/excerpt/keywords. No React, fetching, or new dependencies in the pure core. |
| P1.T4 | done | Unit tests in `src/components/command-palette/__tests__/matcher.test.ts` and `entries.test.ts` covering AC-3/AC-4/AC-5: AND-token matching, case-insensitivity, token-order independence, repeated tokens and extra whitespace behaving as the trimmed token set, substring matching, newline field-boundary, whitespace-only = empty (pages only), page keywords, builder mapping/defaults, grouping incl. identically titled project/post staying in separate groups. |

## Files changed

- `src/lib/nav-destinations.ts` (new)
- `src/components/Header.tsx` (import shared `NAV_DESTINATIONS`; local definition removed)
- `src/components/command-palette/matcher.ts` (new)
- `src/components/command-palette/entries.ts` (new)
- `src/components/command-palette/__tests__/matcher.test.ts` (new)
- `src/components/command-palette/__tests__/entries.test.ts` (new)
- `conductor/tracks/20261212-add-cmdk-command-palette/verification/phase-1.md` (this evidence)

## Verification

Commands run synchronously to completion in this worktree:

| Command | Result |
| --- | --- |
| `pnpm exec vitest run src/components/command-palette/__tests__/` | exit 0 — Test Files 2 passed (2), Tests 38 passed (38) |
| `pnpm type-check` | exit 0 — `tsc --noEmit` clean |
| `pnpm lint` | exit 0 after `pnpm exec biome format --write` on the new/changed files (formatting only); remaining output is 21 pre-existing warnings in unrelated files (e.g. `noArrayIndexKey`, `noNonNullAssertion` in `convex/blog.ts`) and a Biome schema-version info notice — no errors in Phase 1 files |

## Deviations

None. All changes stay within the Phase 1 `Touches` list plus this evidence file. No new dependencies; named exports only in new modules; no `any` or non-null assertions added.

## Primary verification (conductor-implement)

- Phase base: `687ae1d01d091b58b93cf8d2183178f1ac4bd964`; squashed checkpoint: `925555d3c7f946139f36e6512ea3ddbb97cefcc9` (`feat(command-palette): add pure matcher and palette entries`)
- Primary ran `pnpm exec vitest run src/components/command-palette/__tests__/` independently: Test Files 2 passed, Tests 38 passed, exit 0.
- Primary ran `pnpm type-check`: clean, exit 0.
- `phase_guard.py --phase 1`: `ok: true`, `can_squash: true`, no state/secret violations, all changed files in Touches (plus this evidence file).

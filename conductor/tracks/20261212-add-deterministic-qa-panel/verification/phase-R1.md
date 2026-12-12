# Phase R1 Verification — Review fixes (round 1)

- Track: 20261212-add-deterministic-qa-panel — Add deterministic Q&A panel to pixel companion
- Phase: R1 — Review Fixes (round 1)
- Date: 2026-12-12
- Branch: `t3/add-deterministic-qa-panel`
- Base commit: `0396fc83d85b51278661b4cd873b8e874ef559df`
- Head commit (at verification): `87e1092` (evidence commit follows)
- Result: **verified**

## Summary

R1.T1 resolves F1, F2, and F4 in `companion-qa.ts`: the résumé chip href now
points at the existing public `/about` route (there is no public `/resume`
route), weighted phrase scoring matches on word boundaries instead of raw
substrings, and featured-project drill-down also considers individual slug
segments of length >= 4. R1.T2 resolves F3 by single-sourcing
`arrivalGreeting` in `companion-qa.ts`; `PixelCompanion.tsx` imports and
re-exports it, and the panel seed path is unchanged. No weights, fallback
text, or ranking order changed.

## Commits

| Task | Commit | Message |
|------|--------|---------|
| R1.T1 + R1.T2 | `87e1092` | fix(companion-qa): word-boundary matching, /about resume href, slug segments, single-source greeting |
| R1.T3 | (evidence commit) | conductor(verification): Add Phase R1 verification evidence |

## Commands

Exact verification command from the brief, run synchronously in the foreground
(each layer run separately, in order, after the format fix noted below):

`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`

| Layer | Command | Exit | Summary |
|-------|---------|------|---------|
| type-check | `pnpm type-check` (`tsc --noEmit`) | 0 | No errors |
| lint | `pnpm lint` (`biome check .`) | 0 | 21 pre-existing warnings in untouched files + 1 pre-existing biome schema info; no diagnostics in touched files |
| format | `pnpm format:check` (`biome check .`) | 0 | Same 21 pre-existing warnings; touched files formatted clean |
| test | `pnpm test` (`vitest run`) | 0 | 68 files, 505 tests passed (Phase 2 baseline 497; net +8 — 6 F2 word-boundary tests, 2 F4 slug-segment tests) |
| build | `pnpm build` (`vite build`) | 0 | Client + SSR + Nitro built successfully; pre-existing chunk/dynamic-import warnings only |

Overall command exit code: 0.

Note: the first `pnpm lint` run exited 1 with a single biome format error in
the newly added F2 test block (the 1 error among the 21 pre-existing
warnings). The block was reformatted to Biome's layout; a touched-files
`biome check` then passed clean, and the full chain above was re-run green.

## Findings resolved

| ID | Finding | Fix | Test evidence |
|----|---------|-----|---------------|
| F1 | Résumé chip linked to non-existent public `/resume` | `RESUME_HREF` is now `"/about"` in `companion-qa.ts`. Confirmed first in `src/routes/about.tsx`: `createFileRoute("/about")` renders the profile/experience/education sections from the public resume queries; no public `/resume` route file exists under `src/routes/` (only `/admin/resume/`). | The three locked assertions updated to the public route path: two in `companion-qa.test.ts` (about-answer links `[{ label: "résumé", href: "/about" }]`) and one in `CompanionChatPanel.test.tsx` (résumé chip `href` is `/about`). All pass. |
| F2 | Substring collisions: `hi` matched inside `which`/`his`/`this`, `hey` inside `they`, `work` inside `framework` | `scoreWeightedIntents` pads the normalized text and each phrase with spaces and tests `` padded.includes(` ${phrase} `) ``; weights unchanged, multi-word phrases match intact. | New "word-boundary matching" block in `companion-qa.test.ts`: `what is this?` → fallback (greeting score 0), `what is his favorite color?` → fallback (greeting score 0), `which framework does he use?` → not greeting, greeting score 0, falls back; `hi`, `hi there`, `hey` still match greeting. All pre-existing representative/scorer tests pass unmodified. |
| F3 | `arrivalGreeting` duplicated in `PixelCompanion.tsx` and `companion-qa.ts` | Deleted the local definition from `PixelCompanion.tsx`; it now imports `arrivalGreeting` from `./companion-qa` and re-exports it, so existing imports keep working. `companion-qa.ts` does not import the component (no cycle); `CompanionChatPanel` seed path untouched. | `PixelCompanion.test.tsx` and `CompanionChatPanel.test.tsx` pass unchanged (arrival-greeting seed assertions included); the `companion-qa.test.ts` describe is relabeled to record the single-source location. |
| F4 | Drill-down missed slug-only matches (e.g. query `devlog` for slug `devlog-cms` when the title differs) | `findFeaturedProject` adds slug segments of length >= 4 (`normalizedSlug.split(" ")` filtered) as candidates alongside the normalized title and full normalized slug; longest word-boundary match still wins. | New tests in `companion-qa.test.ts` with title "Dev Log CMS" / slug `devlog-cms`: query `devlog` → `project-detail` for `devlog-cms`; query `cms` (3-char segment) → no project match. Pre-existing title/slug/longest-match tests pass unmodified. |

## Evidence paths

- `src/components/features/home/companion-qa.ts` (F1 href, F2 word-boundary scoring, F3 single-source greeting, F4 slug segments)
- `src/components/features/home/PixelCompanion.tsx` (F3 import + re-export; local definition deleted)
- `src/components/features/home/__tests__/companion-qa.test.ts` (F1 assertions ×2, F2 block, F4 tests, F3 describe label)
- `src/components/features/home/__tests__/CompanionChatPanel.test.tsx` (F1 chip href assertion)
- This file: `conductor/tracks/20261212-add-deterministic-qa-panel/verification/phase-R1.md`

## Deviations

1. `src/components/features/home/PixelCompanion.tsx` re-export form: the
   component imports `arrivalGreeting` from `./companion-qa` and re-exports
   the local binding (`export { arrivalGreeting };`) rather than an inline
   `export { arrivalGreeting } from "./companion-qa"` statement — the form
   the brief allowed as equivalent, and the local binding is needed for the
   panel seed. No behavior difference.
2. No existing test phrasings were changed for substring accidents: every
   pre-existing representative-phrasing and scorer test passes unchanged
   under word-boundary matching. The only pre-existing test edits are the
   three F1 href literals (`/resume` → `/about`) and the `arrivalGreeting`
   describe label.
3. The initial lint run failed (exit 1) on Biome formatting of the new F2
   test block; it was reformatted and the full verification chain re-run
   green (see Commands note). No other layer was affected.

## Notes

- Intent weights, tie-break order, fallback text, and suggestion chips are
  unchanged; only the match predicate changed (F2) and drill-down gained
  slug-segment candidates (F4).
- `pnpm lint` / `pnpm format:check` exit 0 with the same 21 pre-existing
  warnings in files outside this phase's Touches as the Phase 2 baseline;
  touched files are diagnostic-free.
- No files outside the phase Touches were modified; plan/spec/review/track
  metadata untouched per the brief rules.

# Phase 1 Verification — Deterministic matcher and answer builders

- Track: 20261212-add-deterministic-qa-panel — Add deterministic Q&A panel to pixel companion
- Phase: 1 — Deterministic matcher and answer builders
- Date: 2026-12-12
- Branch: t3/add-deterministic-qa-panel
- Phase base: ee9f78246a735b75e72ff2ff0453a6570e8a3400
- Head (code): 166f53be2f117cb62b3cc28b8a43e79741db8960
- Result: verified

Task commits: `c23c699` feat(home): add deterministic companion QA intent matcher (P1.T1);
`166f53b` feat(home): add companion QA answer builders (P1.T2). This evidence file is
committed separately on top of the code head, so it is not part of the head SHA above.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| Unit (T1 checkpoint) | `pnpm exec vitest run src/components/features/home/__tests__/companion-qa.test.ts` | 0 | 42 matcher tests passed |
| Unit (T2 checkpoint, post-format) | `pnpm exec vitest run src/components/features/home/__tests__/companion-qa.test.ts` | 0 | 74 tests passed (matcher + builders) |
| Type check | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| Lint | `pnpm lint` | 0 | 21 pre-existing warnings repo-wide (array-index keys, optional-chain suggestions, one non-null assertion in `convex/blog.ts`); none in touched files; pre-existing biome schema-version info notice |
| Format | `pnpm format:check` | 0 | Clean |
| Test (full suite) | `pnpm test` | 0 | 67 files, 484 tests passed, including the 74 new `companion-qa` tests |
| Build | `pnpm build` | 0 | Client, SSR, and Nitro builds succeeded; only pre-existing chunk-size / dynamic-import / route-test-file warnings |

The five layers above were run as the exact chained verification command
`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`,
synchronously in the foreground; every layer exited 0.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-2 | Deterministic intent matcher: normalization, weighted phrase scoring, fixed tie-break priority (project-detail > projects > blog > skills > about > contact > greeting), zero-score fallback | `matchQuestion`/`normalizeQuestion` in `companion-qa.ts`; tests for normalization (case, punctuation, whitespace, hyphens, accents), representative phrasings per intent, equal-score tie-breaks, spec edge example `blog projects`, long unmatched input | verified |
| FR-3 (pure half) | Answer builders map intent + live snapshots to ≤3-line robot text + ≤3 link chips (case-study, post, résumé, social) | Per-intent builders (`buildProjectsAnswer`, `buildProjectDetailAnswer`, `buildBlogAnswer`, `buildSkillsAnswer`, `buildAboutAnswer`, `buildContactAnswer`, `buildGreetingAnswer`, `buildFallbackAnswer`) plus `buildAnswer`/`answerQuestion` dispatch; builder tests incl. chip hrefs `/projects/$slug`, `/blog/$slug`, `/resume` | verified (pure half; rendering is Phase 2) |
| FR-5 | Locked fallback copy `i only know a few tricks: projects, blog, skills, about, contact. try one of those?` with suggestion chips re-shown | `FALLBACK_TEXT` constant asserted verbatim; `buildFallbackAnswer` sets `showSuggestions: true`; `SUGGESTION_CHIPS` (4 texts) each asserted to match its intended intent | verified |
| FR-6 | Empty settled data yields honest one-liners, no fabricated facts | Empty-snapshot tests per builder (projects, blog, skills, about/no-profile, contact) and the fully-empty `answerQuestion` degradation test | verified |
| AC-2 (builder half) | Projects question returns featured chips from live data | `answerQuestion("what projects has he built?", …)` integration test asserts case-study hrefs in list order | verified (builder half) |
| AC-3 | Naming a featured project returns the drill-down answer beating the generic projects intent | Matcher tests (title match, slug-form match, longest-overlapping-title, beats projects score) and `answerQuestion` drill-down integration test | verified |
| AC-4 | Answers stay within ≤3 lines and ≤3 link chips | Caps tests per builder (5 projects/posts, 4 skill categories, 5 contact channels) plus the all-intents caps invariant on a full snapshot | verified |
| AC-7 (builder half) | Unmatched questions and empty data degrade to fallback/honest lines | Fallback integration test on unmatched input and empty-snapshot degradation test | verified (builder half) |

## Evidence paths

- `src/components/features/home/companion-qa.ts` — matcher (P1.T1) and answer builders (P1.T2)
- `src/components/features/home/__tests__/companion-qa.test.ts` — 74 tests (42 matcher-era + builder/caps/integration)
- `conductor/tracks/20261212-add-deterministic-qa-panel/verification/phase-1.md` — this file
- Commits: `c23c699` (P1.T1), `166f53b` (P1.T2)

## Deviations

No files outside the phase Touches were changed. Design decisions taken within the
brief's latitude, recorded here for Phase 2:

- **Greeting helper mirrored, not imported.** `arrivalGreeting` in `PixelCompanion.tsx`
  is unexported and that file is out of Touches this phase, so `companion-qa.ts` exports
  a mirror with the exact RM-13 hour buckets (<12 morning, <17 afternoon, else evening;
  local hour), covered by boundary tests at hours 0/11/12/16/17/23. Phase 2 may
  deduplicate when it touches the hero wiring.
- **Empty-submit handling lives in the matcher (defensively).** Empty or
  punctuation-only input normalizes to `""`, scores zero, and yields the fallback
  intent; `isEmptyQuestion` is exported. Per the spec Edge Cases the panel must still
  ignore empty submits before calling the matcher, so this branch is unreachable from
  the UI. Documented in the module JSDoc.
- **Slug matching interpretation.** "Slug segments" is implemented as the full
  normalized slug phrase (hyphens become spaces) matched alongside the normalized
  title; when several projects match, the longest matching candidate wins (ties keep
  list order). Individual slug segments alone do not trigger drill-down.
- **Pending vs settled-empty.** Builder snapshot fields left `undefined` are treated
  as settled-empty (FR-6 one-liners). Phase 2 must render `thinking…` while queries
  are pending and only call builders once settled; this contract is documented in the
  module.
- **Contact channel sources.** Settings keys `socialGitHub`, `socialLinkedIn`,
  `socialTwitter` (per `src/components/seo.tsx` shapes) plus `email`/`contactEmail`,
  with profile `email`/`githubUrl`/`linkedinUrl`/`websiteUrl` as fallbacks. A twitter
  handle (non-URL) becomes a `https://twitter.com/<handle>` chip; non-string setting
  values are ignored. Chip order is email, github, linkedin, website, twitter, capped
  at 3.
- **Suggestion chips.** The four exported chip texts are `show me his projects`,
  `show me the blog`, `what are his skills?`, `how do i contact him?` (projects, blog,
  skills, contact). The about intent has no chip; it remains reachable by typing.

## Notes

Phase 2 API surface exported from `src/components/features/home/companion-qa.ts`:
`matchQuestion(text, featuredProjects?)`, `answerQuestion(text, snapshot?, options?)`,
`buildAnswer(match, snapshot?, options?)`, the per-intent builders,
`arrivalGreeting(timestamp)`, `normalizeQuestion`, `isEmptyQuestion`, `FALLBACK_TEXT`,
`SUGGESTION_CHIPS`, `MAX_QA_LINES`/`MAX_QA_LINKS` (3/3), `RESUME_HREF`, and the types
`CompanionQaIntent`, `CompanionQaMatch`, `CompanionQaSnapshot`, `CompanionQaAnswer`,
`CompanionQaLink`, `QaProjectSnapshot`, `QaBlogPostSnapshot`, `QaSkillSnapshot`,
`QaProfileSnapshot`, `QaExperienceSnapshot`. Snapshot types are structural minimums, so
Convex `listFeatured`/`listRecent`/`listVisible`/`getProfile`/`getExperiences`/
`getPublic` rows pass directly. `answerQuestion` is the intended one-call entry point
for the panel; `options.now` makes greeting answers deterministic in tests.

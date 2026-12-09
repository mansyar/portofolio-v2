# Integrated Verification — Add project case-study pages

- **Track:** `20261210-add-project-case-study-pages`
- **Phase:** Integrated (all phases)
- **Date:** 2026-12-10
- **Branch:** `t3/conductor-implement-project-case-study-pages`
- **Base commit:** `47a93ab feat(convex): Rewrite stored old-domain URLs to ansyar.dev (#19)` (track base); phase work from `e3ae0b0`
- **Head commit:** `a8acd9a chore(conductor): verify phase 2 of track 20261210-add-project-case-study-pages`
- **Result:** `verified`

## Commands

Run by the primary agent in the foreground on 2026-12-10, sequentially, each exit code captured:

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| lint | `pnpm lint` | 0 | Biome: 202 files, 21 pre-existing warnings, 0 errors |
| format | `pnpm format:check` | 0 | Biome check passed; same 21 pre-existing warnings |
| unit | `pnpm test` | 0 | Vitest: 60 test files, 279 tests passed (266 baseline at track start + 13 new) |
| build | `pnpm build` | 0 | Vite client + SSR + Nitro build succeeded in 44.61s |

Equivalent chain: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | `role`/`timeline`/`metrics` persist via schema + create/update; omitted stay undefined; `bySlug` still `isVisible`-gated | `convex/__tests__/projects.caseStudy.test.ts`; `verification/phase-1.md` | pass |
| AC-2 | Admin form renders the three labelled fields, edit initials appear, submit payload carries trimmed values (empty → undefined) on new + edit | `ProjectForm.test.tsx`; `verification/phase-1.md` | pass |
| AC-3 | Detail page renders role/timeline meta row and metrics Markdown block when present; nothing when absent/whitespace; existing sections unchanged | `ProjectCaseStudyMeta.test.tsx`; `verification/phase-2.md` | pass |
| AC-4 | Card shows "Read case study" CTA iff narrative content exists (incl. metrics-only); pitch-only unchanged | `project-card.test.tsx`; `verification/phase-2.md` | pass |
| AC-5 | Full test suite + build pass | Integrated run above (279 tests, build exit 0) | pass |
| AC-6 | 7-project authoring checklist recorded; post-deploy manual exception named | `verification/phase-2.md` § Seven-project authoring checklist / Post-deploy manual-exception note | pass |

## Evidence

- `conductor/tracks/20261210-add-project-case-study-pages/verification/phase-1.md`
- `conductor/tracks/20261210-add-project-case-study-pages/verification/phase-2.md`
- Phase checkpoints: Phase 1 `4fe0197`, Phase 2 `6ca642d` (squashed task commits)

## Deviations

- Phase 2 caller wiring in `ProjectsGrid.tsx`, `ProjectsSection.tsx`, `RelatedProjects.tsx` (outside original Touches): passes already-fetched narrative fields to `ProjectCard`; required for the CTA to be reachable in production. Accepted by primary as smallest-necessary.
- `ProjectCaseStudyMeta` uses a static `MarkdownContent` import (lazy stayed suspended under Vitest/jsdom); Rollup warns the chunk stays in the `projects._slug` route chunk; build passes. Recorded in phase-2 evidence.
- Phase 1 edit route also maps pre-existing `challenge`/`approach`/`outcome` from the loaded project (within Touches) so the narrative group round-trips. Recorded in phase-1 evidence.

## Notes

- Lint/format report 21 pre-existing warnings (unchanged from baseline; none introduced by this track's files beyond a suppressed `role`-prop false positive in the new meta test, documented in phase-2 evidence).
- Post-deploy manual exception (AC-6): after deploy, manually confirm one case-study project (ROLE/TIMELINE meta row, METRICS Markdown block, card CTA) and one pitch-only project (no meta/metrics/CTA). Production copy authoring for the 7 checklist slugs is owner work in the admin, out of scope for code.
- Coverage gates not run as a separate command in this verification; the configured test/lint/type-check/build chain above is the workflow verification gate for this track.

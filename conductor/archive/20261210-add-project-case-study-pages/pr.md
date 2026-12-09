## Summary

Adds project case-study pages to the portfolio (track `20261210-add-project-case-study-pages`, PROGRESS Phase 10): projects gain optional `role`, `timeline`, and `metrics` fields that persist end-to-end (schema → create/update mutations → admin form), render on the project detail page after the outcome section when present, and are signalled on project cards by a "Read case study" CTA whenever narrative content exists. Existing projects without the new fields render exactly as before; no migration and no new dependencies.

## Track

- **ID:** `20261210-add-project-case-study-pages`
- **Type:** `feature`
- **Spec:** [`conductor/archive/20261210-add-project-case-study-pages/spec.md`](conductor/archive/20261210-add-project-case-study-pages/spec.md)
- **Plan:** [`conductor/archive/20261210-add-project-case-study-pages/plan.md`](conductor/archive/20261210-add-project-case-study-pages/plan.md)
- **Review:** [`conductor/archive/20261210-add-project-case-study-pages/review.md`](conductor/archive/20261210-add-project-case-study-pages/review.md)

## What happened

| Phase | Goal | Result | Checkpoint | Notes |
| --- | --- | --- | --- | --- |
| 1: Backend fields and admin authoring round-trip | Role/timeline/metrics persist schema → mutations → admin form (new + edit), proven by tests | verified | `4fe0197` | Edit route also maps pre-existing `challenge`/`approach`/`outcome` from the loaded project so the narrative group round-trips (within Touches; prevents data loss on edit) |
| 2: Presentation, card CTA, and authoring checklist | Detail page surfaces role/timeline/metrics, cards signal case-study presence, tests pin present/absent, authoring checklist recorded | verified | `6ca642d` | Caller wiring in `ProjectsGrid`/`ProjectsSection`/`RelatedProjects` passes already-fetched narrative fields to `ProjectCard` (otherwise CTA unreachable in production); static `MarkdownContent` import in `ProjectCaseStudyMeta` (lazy import stayed suspended under Vitest/jsdom; build passes with a chunking warning) |

## Requirements

- [x] `FR-1` — Optional `role`/`timeline`/`metrics` on the projects schema and create/update mutations; existing documents remain valid (test: `convex/__tests__/projects.caseStudy.test.ts`)
- [x] `FR-2` — Labelled Role/Timeline/Metrics admin inputs after Outcome, initialised on edit, submitted trimmed with empty→undefined on new + edit (test: `src/components/features/__tests__/ProjectForm.test.tsx`)
- [x] `FR-3` — Detail page renders role/timeline meta row and metrics Markdown block when present (trim-aware), nothing when absent/whitespace, existing sections unchanged (test: `src/components/features/__tests__/ProjectCaseStudyMeta.test.tsx`)
- [x] `FR-4` — Card "Read case study" CTA iff any of fullDescription/challenge/approach/outcome/metrics is non-empty after trim (incl. metrics-only); pitch-only cards unchanged (test: `src/components/ui/__tests__/project-card.test.tsx`)
- [x] `FR-5` — Behavioural tests for persistence, form round-trip, present/absent/whitespace rendering, and CTA presence/absence
- [x] `FR-6` — 7-project authoring checklist (portfolio-v2, pediatric-management-system, chasing-chapters, carbon-sequestration-simulator, portfolio-os, little-alif, gd-tools) and post-deploy manual-exception note in phase-2 evidence; no production copy fabricated
- [x] `NFR-1` — Backward compatible: optional fields, no migration
- [x] `NFR-2` — Labelled inputs and discernible CTA link text
- [x] `NFR-3` — No new dependencies, no production secrets
- [x] `AC-1`…`AC-6` — all met (see integrated verification)

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `conductor/archive/20261210-add-project-case-study-pages/verification/integrated.md` |
| lint | `pnpm lint` | pass (21 pre-existing warnings, 0 errors) | same |
| format | `pnpm format:check` | pass | same |
| unit | `pnpm test` | pass (60 files, 279 tests; +13 new) | same |
| build | `pnpm build` | pass | same |

## Review

- **Verdict:** `PASS`
- **Rounds:** 1
- **Fixed:** 0 findings (none reported)
- **Accepted/deferred:** 0 (see `review.md`)

## Deviations and risks

- Phase 2 caller wiring (`ProjectsGrid.tsx`, `ProjectsSection.tsx`, `RelatedProjects.tsx`): pass the already-fetched narrative fields through to `ProjectCard`. Required — the queries return full documents but callers previously dropped those fields, so the new CTA props would never be supplied in production. Smallest change that makes FR-4 reachable; reviewer-verified acceptable.
- `ProjectCaseStudyMeta` imports `MarkdownContent` statically instead of lazily: the lazy import stayed suspended under Vitest/jsdom. Trade-off: Rollup warns `markdown-content` stays in the split `projects._slug` route chunk; build passes.
- Media: skipped. `pr.media: always`, but this worktree has no Convex env configured (`.env*` absent), so a local capture could only show an unconfigured/empty state, not the feature. Visual confirmation is the documented post-deploy manual exception (AC-6): after deploy, check one case-study project (meta row + METRICS block + card CTA) and one pitch-only project (no meta/CTA).

## Follow-ups

- Owner authoring (out of code scope): fill role/timeline/metrics/narrative copy for the 7 checklist projects in the admin after deploy, then perform the post-deploy manual check above.
- Optional: restore lazy `MarkdownContent` loading in `ProjectCaseStudyMeta` if a test harness for lazy imports is introduced.

## Rollback

```bash
# Merge commit
git revert --no-edit -m 1 <merge-commit>

# Squash commit
git revert --no-edit <squash-commit>
```

No migration or data rollback needed: the new fields are optional strings; reverting the code leaves any authored values inert in the database, and existing documents were never modified.

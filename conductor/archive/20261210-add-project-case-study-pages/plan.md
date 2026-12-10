# Add project case-study pages (PROGRESS Phase 10) — Implementation Plan

> **Branch:** `t3/conductor-implement-project-case-study-pages`
> **Base:** `main` @ `47a93ab86a4fc6c82b7fbc96e009ef9a15f367f7`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Backend fields and admin authoring round-trip

- **Goal:** Role/timeline/metrics persist end to end: schema → create/update
  mutations → admin form (new + edit routes), proven by tests.
- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2
- **Touches:** `convex/schema.ts`, `convex/projects.ts`,
  `convex/__tests__/projects.caseStudy.test.ts`,
  `src/components/features/ProjectForm.tsx`,
  `src/components/features/__tests__/ProjectForm.test.tsx`,
  `src/routes/admin/projects/$id.tsx`, `src/routes/admin/projects/new.tsx`,
  `conductor/tracks/20261210-add-project-case-study-pages/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Schema and mutation args** — covers: FR-1 — add optional `role`, `timeline`, `metrics` strings to the `projects` table in `convex/schema.ts` and to both the create and update arg blocks in `convex/projects.ts`, following the existing optional narrative-field pattern
- [x] **P1.T2: Admin form and route mappings** — covers: FR-2 — add labelled role/timeline/metrics inputs to the narrative section group in `ProjectForm.tsx` (after outcome), wire initial values and submit mapping (empty → undefined), and map the fields in `src/routes/admin/projects/$id.tsx` (edit) and `src/routes/admin/projects/new.tsx` (defaults)
- [x] **P1.T3: Backend and form tests** — covers: FR-1, FR-2 — add `convex/__tests__/projects.caseStudy.test.ts` proving create/update persistence and `bySlug` return (including omitted → undefined and the `isVisible` gate), following existing convex-test patterns; extend `ProjectForm.test.tsx` for the three new fields' rendering, edit initials, and submit payload

**Result:** verified
**Checkpoint:** 4fe0197
**Evidence:** conductor/tracks/20261210-add-project-case-study-pages/verification/phase-1.md

## Phase 2: Presentation, card CTA, and authoring checklist

- **Goal:** Detail page surfaces role/timeline/metrics, cards signal
  case-study presence, presentation tests pin present/absent rendering, and
  the owner authoring checklist is recorded.
- **Depends on:** Phase 1
- **Covers:** FR-3, FR-4, FR-5, FR-6, AC-3, AC-4, AC-5, AC-6
- **Touches:** `src/routes/projects.$slug.tsx`,
  `src/components/features/ProjectCaseStudyMeta.tsx`,
  `src/components/features/__tests__/ProjectCaseStudyMeta.test.tsx`,
  `src/components/ui/project-card.tsx`,
  `src/components/ui/__tests__/project-card.test.tsx`,
  `conductor/tracks/20261210-add-project-case-study-pages/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P2.T1: Detail-page meta and metrics rendering** — covers: FR-3 — create `ProjectCaseStudyMeta` presentational component rendering the role/timeline meta row and the metrics Markdown block (trim-empty fields render nothing; metrics sits after the outcome section), and wire it into `src/routes/projects.$slug.tsx` without changing existing sections
- [x] **P2.T2: Card case-study CTA** — covers: FR-4 — derive narrative presence in `ProjectCard` (any of fullDescription/challenge/approach/outcome/metrics non-empty after trim) and render a "Read case study" CTA linking to the detail page only when present
- [x] **P2.T3: Presentation tests** — covers: FR-5 — test `ProjectCaseStudyMeta` present/absent rendering (including whitespace-only) and extend `project-card.test.tsx` for CTA present (including metrics-only) and absent (pitch-only) cases
- [x] **P2.T4: Authoring checklist and final verification** — covers: FR-6 — write `verification/phase-2.md` with the 7-project authoring checklist and the post-deploy manual-exception note, then run the full Phase 2 Verification command (including build) exactly as written and record the results

**Result:** verified
**Checkpoint:** 6ca642d
**Evidence:** conductor/tracks/20261210-add-project-case-study-pages/verification/phase-2.md
**Deviations:** caller wiring in `ProjectsGrid.tsx`, `ProjectsSection.tsx`, `RelatedProjects.tsx` (pass already-fetched narrative fields to `ProjectCard`; otherwise the CTA is unreachable in production) and static `MarkdownContent` import in `ProjectCaseStudyMeta` (lazy import stayed suspended under Vitest/jsdom; build passes with a chunking warning) — see phase-2 evidence.

<!--
Review fixes are appended by `conductor-review` as:

## Phase R1: Review Fixes

- **Goal:** Resolve review findings ...
- **Depends on:** Phase 2
- **Covers:** review findings
- **Touches:** ...
- **Verification:** ...
- **Status:** pending

- [ ] **R1.T1: Resolve <finding ID>** — covers: <finding ID>
-->

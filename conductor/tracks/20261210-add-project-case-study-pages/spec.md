# Add project case-study pages (PROGRESS Phase 10) — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Complete the half-built case-study capability on the existing project detail
pages. Discovery during the spec interview: `projects` already carries
`fullDescription` (overview), `challenge`, `approach`, and `outcome` —
schema, create/update mutations, admin form fields, and detail-page Markdown
sections all exist end to end. Missing are role/timeline/quantified-outcome
fields, detail-page rendering for them, a card affordance signalling
story-rich projects, round-trip test coverage, and an authoring checklist.
This track completes those pieces. Promoted from roadmap RM-3 (feature,
high; PROGRESS Phase 10).

## Problem / Motivation

Recruiters get a title, a pitch, tech badges, and screenshots — but no
structured story: no role, no timeline, no quantified outcome, and nothing
on the listing distinguishes a project with a full narrative from a stub.
Phase 10 has sat planned since January while later phases were built around
it. The primary goal (get hired) depends on exactly this depth.

## Goals & Success Metrics

- **Goal:** Any visible project can carry a complete case study authored in
  the admin CMS, presented on its detail page and signalled from the listing.
- **Metric:** Role/timeline/metrics persist form → Convex → page in tests;
  card CTA appears iff narrative content exists; authoring checklist covers
  all 7 current projects.

## Scope

### In Scope

- Optional `role`, `timeline`, `metrics` string fields on `projects`:
  schema plus create/update mutation args.
- Admin project form fields for the three new fields (narrative section
  group, after outcome), wired through the new/edit admin routes.
- Detail page (`/projects/$slug`): role/timeline meta row and a metrics
  block, rendered only when present; existing overview / challenge /
  approach / outcome / gallery / related sections unchanged.
- `ProjectCard` "Read case study" CTA shown iff narrative content exists.
- Tests: form mapping, mutation round-trip, card CTA, detail meta/metrics
  rendering.
- Authoring checklist evidence for the 7 current projects (owner CMS
  authoring post-deploy).

### Out of Scope

- Writing production case-study copy (owner-authored in the CMS after
  deploy; this track provides capability + checklist).
- New tables or routes (extends `projects` and the existing detail page).
- Editor changes (narrative sections remain Markdown strings rendered by
  the existing `MarkdownContent`).
- Visibility/publish semantics changes (`isVisible` gating unchanged).
- RM-4 freshness signals, RM-5 debt burndown, related-projects redesign.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | `projects` schema and create/update mutation args accept and persist optional `role`, `timeline`, and `metrics` strings; existing documents remain valid unchanged | must |
| FR-2 | Admin project form exposes role/timeline/metrics in the narrative section group; the new and edit admin routes round-trip them (empty submitted as undefined, matching the existing field pattern); every new input has an associated label | must |
| FR-3 | Detail page renders a role/timeline meta row when either field is present, and a metrics block (Markdown, rendered after the outcome section) when present; absent or whitespace-only fields render nothing; all existing sections render unchanged | must |
| FR-4 | `ProjectCard` shows a "Read case study" CTA iff narrative content exists — any of `fullDescription`, `challenge`, `approach`, `outcome`, or `metrics` non-empty after trimming. Otherwise the card renders exactly as today (it already links to the detail page) | must |
| FR-5 | Tests pin the round trip: form field rendering and submit mapping for the new fields, mutation persistence (`create`/`update` → `bySlug`), card CTA present/absent, and detail meta/metrics rendering present/absent | must |
| FR-6 | Phase evidence contains an authoring checklist for the 7 current projects (portfolio-v2, pediatric-management-system, chasing-chapters, carbon-sequestration-simulator, portfolio-os, little-alif, gd-tools) plus the manual post-deploy content exception note | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Backward compatible: all new fields optional; no data migration; existing documents and queries unchanged in shape except additive fields |
| NFR-2 | Accessibility: labelled form inputs and a discernible link-text CTA, following the surrounding components' WCAG 2.2 AA patterns |
| NFR-3 | No new dependencies; verification needs no production secrets (convex-test fixtures and mocked-query component tests, per workflow) |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Mutation round-trip: create/update with role/timeline/metrics persists them and `bySlug` returns them; omitted fields stay undefined | FR-1 |
| AC-2 | Form test: the three new labelled fields render, edit-route initial values appear, and the submit payload carries them (empty → undefined) | FR-2 |
| AC-3 | Detail rendering test: meta row and metrics block appear when fields are present and are absent when they are not; existing sections still render | FR-3 |
| AC-4 | Card test: "Read case study" CTA is rendered iff narrative content is present (including metrics-only), and absent for pitch-only projects | FR-4 |
| AC-5 | Full verification passes: `pnpm test` including the new tests, and `pnpm build` at the final phase | FR-5 |
| AC-6 | Phase evidence contains the 7-project authoring checklist and records owner CMS authoring as the post-deploy manual exception | FR-6 |

## Edge Cases

- Whitespace-only narrative fields are treated as absent in rendering and
  in the card CTA derivation.
- `metrics` without `outcome` renders as its own block after the outcome
  position in the narrative flow.
- Role/timeline/metrics on an invisible project remain gated by the
  existing `isVisible` check in `bySlug` (detail page 404s as today).
- Legacy documents without the new fields render exactly as before.

## Dependencies

- **Tracks:** `20261210-complete-ansyar-dev-domain-migration` (roadmap
  RM-1) — complete and merged; satisfied.
- **External:** none in-track. Post-deploy case-study copy is owner CMS
  authoring (FR-6 manual exception).

## Open Questions & Assumptions

- **Assumption:** Narrative section bodies remain Markdown strings rendered
  by the existing `MarkdownContent` component (no editor change).
- **Assumption:** `role`, `timeline`, and `metrics` are plain strings;
  `metrics` may itself contain short Markdown (it renders through the same
  component, after the outcome section).
- **Assumption:** The 7 project slugs from the RM-9 stored-URL scan are the
  current project population for the authoring checklist.
- **Assumption:** The detail-page meta/metrics rendering is extracted into a
  small presentational component (`ProjectCaseStudyMeta`) so present/absent
  rendering is unit-testable without route-boundary mocking; existing
  sections stay in the route file untouched.

## References

- Roadmap RM-3 (`conductor/roadmap.md`); `docs/PROGRESS.md` Phase 10
- Existing foundation: `convex/schema.ts` (projects), `convex/projects.ts`,
  `src/components/features/ProjectForm.tsx`,
  `src/routes/projects.$slug.tsx`, `src/components/ui/project-card.tsx`
- `conductor/workflow.md` — Verification Strategy and `manual_exceptions`

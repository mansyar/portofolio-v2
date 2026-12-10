# Add content-freshness signals to the admin dashboard — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Add admin-only freshness signals — a dashboard stale-content queue plus
age badges in the admin lists — driven by auto-maintained timestamps and
per-type staleness thresholds. Promoted from roadmap RM-4 (feature, medium);
this answers the content-freshness open question recorded in
`conductor/product.md`.

## Problem / Motivation

No staleness signal exists anywhere: projects, posts, and resume data can
age silently, and product.md names content staleness a top risk to the
primary goal (credibility with recruiters). The content surface is growing
(case studies from RM-3, agent-authored posts), and the sole admin has no
worklist for “what should I review next”. Discovery during the spec
interview confirmed the schema carries no `updatedAt` on projects,
blogPosts, or resumeProfile — only `_creationTime` (and `publishedAt` for
posts) — so edits are currently invisible to any age computation.

## Goals & Success Metrics

- **Goal:** The admin dashboard surfaces stale content (oldest first) and
  admin lists badge each row's freshness, from maintained timestamps.
- **Metric:** Freshness query returns correct per-type counts and queue
  under the 90d/180d thresholds in tests; editing content refreshes its
  signal (updatedAt bump proven by mutation tests); all-fresh state renders
  explicitly when nothing is stale.

## Scope

### In Scope

- Optional auto-maintained `updatedAt` on `projects`, `blogPosts`,
  `resumeProfile` (schema + create/update/publish mutation wiring).
- One pure shared freshness module (thresholds, effective-time resolution,
  age/stale helpers) used by both the server query and client badges.
- Admin-gated dashboard freshness query: per-type totals/stale counts and a
  bounded oldest-first stale queue.
- Dashboard queue section on `/admin` and freshness badges in the admin
  project/blog lists.
- Tests: freshness boundaries, query filtering/counts/ordering/gate,
  `updatedAt` maintenance, badge and queue rendering.

### Out of Scope

- A manual “mark reviewed” stamp or any reviewed-at field (timestamps only).
- Public-facing freshness UI of any kind (admin surfaces only).
- Backfill migration for legacy documents (lazy fallback instead).
- Scheduled reminders, email digests, or notifications.
- Freshness for skills/uses/settings tables (projects, posts, resume only).

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Auto-maintained `updatedAt`: optional field added to `projects`, `blogPosts`, and `resumeProfile`; create sets it and content update mutations bump it to `Date.now()` (projects create/update; blog createPost/updatePost/publishScheduled; resume updateProfile). No manual reviewed-stamp. Legacy documents resolve effective time as `updatedAt ?? publishedAt ?? _creationTime` (posts) and `updatedAt ?? _creationTime` (projects/resume) | must |
| FR-2 | Admin-gated dashboard freshness query returns per-type `{ total, staleCount }` plus a bounded oldest-first stale queue across visible projects, published posts, and the resume singleton. Thresholds: projects/resume 90 days, posts 180 days, as named constants in one pure module shared by the server query and client badges; ages computed server-side | must |
| FR-3 | Dashboard queue UI on `/admin`: per-type stale/total summary and stale item rows (title, type, age in days, last-updated date, edit link to the relevant admin editor); an explicit all-fresh empty state; loading skeleton consistent with existing dashboard patterns | must |
| FR-4 | List badges: admin project and blog list rows show a text freshness badge (stale state with age, e.g. “Stale · 214d”, or fresh age) via a shared badge component — state conveyed by text, not colour alone | must |
| FR-5 | Queue scope discipline: invisible projects and draft/scheduled posts are excluded; a missing resume profile is reported as absent, not stale; future timestamps clamp age to ≥ 0 | must |
| FR-6 | Tests pin: freshness boundaries (89/90/91d, 179/180/181d, fallback chain, future clamp), dashboard query (admin gate, filtering, counts, ordering, limit), `updatedAt` maintenance (create sets, update bumps), and badge/queue rendering including the empty state | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Admin-only surfaces; zero public UI or public API change |
| NFR-2 | Single threshold source: one pure module imported by both the server query and client components — no duplicated constants to drift |
| NFR-3 | No new dependencies; verification needs no production secrets (convex-test fixtures and mocked-query component tests, per workflow) |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Mutation tests: create sets `updatedAt`, content update bumps it, and legacy documents without the field resolve effective time via the fallback chain | FR-1 |
| AC-2 | Query tests: counts and queue are correct under the 90d/180d thresholds; drafts and invisible projects excluded; oldest first; limit respected; unauthenticated calls are rejected | FR-2, FR-5 |
| AC-3 | Dashboard component test: stale rows render with age and edit links; the all-fresh empty state renders when nothing is stale | FR-3 |
| AC-4 | Badge/list tests: stale and fresh text badges appear on admin project/blog list rows | FR-4 |
| AC-5 | Threshold boundary unit tests pass (89/90/91d projects, 179/180/181d posts, future-timestamp clamp) | FR-2, FR-6 |
| AC-6 | Full verification passes (`pnpm test` including new tests; `pnpm build` at the final phase) | FR-6 |

## Edge Cases

- A post published long ago but recently edited: `updatedAt` wins over
  `publishedAt`, so genuine maintenance refreshes freshness.
- Scheduled/draft posts never appear in the queue (published only), even
  if their last edit is old.
- Resume profile absent (no singleton document yet): the resume type
  reports absent in the summary rather than a stale item or an error.
- Clock skew / future timestamps: age clamps to 0 and never reports stale.
- Bulk visibility/feature toggles do not bump `updatedAt` (content edits
  only), so toggling visibility cannot disguise stale content as fresh.

## Dependencies

- **Tracks:** none.
- **External:** none.

## Open Questions & Assumptions

- **Assumption (clarification of the timestamps-only decision):** because
  no `updatedAt` exists today, “existing timestamps only” is implemented as
  auto-maintained `updatedAt` (set on create, bumped on content update)
  with lazy legacy fallback — no manual reviewed-stamp, no backfill.
- **Assumption:** thresholds are code constants (90d projects/resume, 180d
  posts) tunable later from real usage; they are not user-configurable in
  this track.
- **Assumption:** freshness applies to the resume *profile* singleton only,
  not to experience/education/certification sub-documents.

## References

- Roadmap RM-4 (`conductor/roadmap.md`)
- `conductor/product.md` — Risks (content staleness) and Open Questions
  (content freshness mechanism)
- Existing surfaces: `convex/dashboard.ts`, `convex/schema.ts`,
  `src/routes/admin/index.tsx`, `src/routes/admin/projects/index.tsx`,
  `src/routes/admin/blog/index.tsx`

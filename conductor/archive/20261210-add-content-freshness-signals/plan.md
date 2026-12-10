# Add content-freshness signals to the admin dashboard — Implementation Plan

> **Branch:** `t3/content-freshness-signals`
> **Base:** `main` @ `4c360eb0ff59974c0305f848e7c681ac04d370cc`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Maintained timestamps and freshness query

- **Goal:** `updatedAt` is maintained on content mutations and an
  admin-gated freshness query returns correct counts and queue.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-5, AC-1, AC-2, AC-5
- **Touches:** `convex/schema.ts`, `convex/lib/freshness.ts`, `convex/projects.ts`,
  `convex/blog.ts`, `convex/resume.ts`, `convex/dashboard.ts`,
  `convex/__tests__/dashboard.freshness.test.ts`,
  `conductor/tracks/20261210-add-content-freshness-signals/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Schema and shared freshness lib** — covers: FR-1, FR-2 — add optional `updatedAt` to `projects`, `blogPosts`, and `resumeProfile` in `convex/schema.ts`; create pure `convex/lib/freshness.ts` exporting per-type thresholds (90d projects/resume, 180d posts), effective-time resolution (`updatedAt ?? publishedAt ?? _creationTime` for posts, `updatedAt ?? _creationTime` otherwise), clamped age-in-days, and stale checks, with no server-only imports so client components can import it
- [x] **P1.T2: Maintained updatedAt wiring** — covers: FR-1 — set `updatedAt` on create and bump on content update in `convex/projects.ts` (create/update), `convex/blog.ts` (createPost/updatePost/publishScheduled), and `convex/resume.ts` (updateProfile); bulk visibility/feature toggles excluded
- [x] **P1.T3: Freshness query and backend tests** — covers: FR-2, FR-5, FR-6 — implement admin-gated `getFreshnessSummary` in `convex/dashboard.ts` (per-type total/stale counts; bounded oldest-first stale queue with type, title/slug, effective timestamp, age days, and edit target id; visible-projects and published-posts filtering; resume singleton/absent handling) and add `convex/__tests__/dashboard.freshness.test.ts` covering threshold boundaries (89/90/91d, 179/180/181d), fallback chain, future clamp, filtering, ordering/limit, admin gate, and updatedAt maintenance round-trip

**Result:** verified
**Checkpoint:** df6bed4
**Evidence:** conductor/tracks/20261210-add-content-freshness-signals/verification/phase-1.md

## Phase 2: Dashboard queue and list badges

- **Goal:** Admin dashboard shows the stale queue and admin lists badge
  freshness, with UI tests pinning present/empty states.
- **Depends on:** Phase 1
- **Covers:** FR-3, FR-4, FR-6, AC-3, AC-4, AC-6
- **Touches:** `src/routes/admin/index.tsx`, `src/routes/admin/projects/index.tsx`,
  `src/routes/admin/blog/index.tsx`, `src/components/features/FreshnessBadge.tsx`,
  `src/routes/__tests__/admin-dashboard.test.tsx`,
  `conductor/tracks/20261210-add-content-freshness-signals/verification/phase-2.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified

- [x] **P2.T1: FreshnessBadge component** — covers: FR-4 — create `src/components/features/FreshnessBadge.tsx` rendering text-carried stale/fresh state with age (e.g. “Stale · 214d” vs fresh age) from the shared `convex/lib/freshness` helpers, following existing badge patterns
- [x] **P2.T2: Dashboard queue section** — covers: FR-3 — add a freshness section to `src/routes/admin/index.tsx` consuming `getFreshnessSummary`: per-type stale/total summary, oldest-first stale rows (title, type, age, last-updated date, edit link to `/admin/projects/$id`, `/admin/blog/$id`, or `/admin/resume`), all-fresh empty state, and loading skeleton consistent with the existing dashboard
- [x] **P2.T3: Admin list badges** — covers: FR-4 — render `FreshnessBadge` in each row of `src/routes/admin/projects/index.tsx` and `src/routes/admin/blog/index.tsx` using the effective timestamps already returned by the admin list queries
- [x] **P2.T4: UI tests and final verification** — covers: FR-6 — extend `src/routes/__tests__/admin-dashboard.test.tsx` (queue rows, edit-link targets, all-fresh empty state, loading state) and admin list tests (stale/fresh badge text), then run the full Phase 2 Verification command including build and record results in phase evidence

**Result:** verified
**Checkpoint:** a079652
**Evidence:** conductor/tracks/20261210-add-content-freshness-signals/verification/phase-2.md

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

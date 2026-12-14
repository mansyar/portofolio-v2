# Decouple e2e tests from production Convex — Implementation Plan

> **Branch:** `fix/20261214-fix-e2e-prod-convex-coupling`
> **Base:** `main` @ `a4af49d6423aab5617feba89243a3fdfa4fc5a2f`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Degradation helper + public loaders

- **Goal:** All seven public awaited loaders resolve with fallback data when Convex queries reject
- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-2
- **Touches:** `src/lib/convex/degrade-query.ts`, `src/routes/about.tsx`, `src/routes/blog.index.tsx`, `src/routes/blog.$slug.tsx`, `src/routes/projects.index.tsx`, `src/routes/projects.$slug.tsx`, `src/routes/skills.tsx`, `src/routes/uses.tsx`, `src/routes/__tests__/loader-degradation.test.tsx`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P1.T1: Shared degradation helper** — covers: FR-1
  - [x] **P1.T1.1: Wrap ensure/prefetch calls so query failures resolve to fallback instead of throwing**
  - [x] **P1.T1.2: Helper unit tests with a rejecting query client**
- [x] **P1.T2: Migrate the seven public loaders** — covers: FR-2
  - [x] **P1.T2.1: about, blog.index, blog.$slug, projects.index, projects.$slug, skills, uses use the helper**
  - [x] **P1.T2.2: Empty-state guards where components receive no data (esp. slug routes)**
- [x] **P1.T3: Loader regression tests** — covers: AC-2

## Phase 2: Home sections empty states

- **Goal:** Home renders shell + empty states with the backend unreachable
- **Depends on:** Phase 1
- **Covers:** FR-3, AC-3
- **Touches:** `src/routes/index.tsx`, `src/components/features/home/SkillsSection.tsx`, `src/components/features/home/ProjectsSection.tsx`, `src/components/features/home/BlogSection.tsx`, home degradation tests
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified

- [x] **P2.T1: Home query degradation** — covers: FR-3
  - [x] **P2.T1.1: Suspense sections render empty states on rejected queries; static shell intact**
  - [x] **P2.T1.2: TerminalSessionWithData tolerates missing featured projects**
- [x] **P2.T2: Home degradation tests** — covers: AC-3

## Phase 3: Playwright dummy backend + docs + full gates

- **Goal:** E2E deterministic against a dummy URL; docs no longer describe the prod default; missing-env throw preserved
- **Depends on:** Phase 2
- **Covers:** FR-4, FR-5, AC-1, AC-4, AC-5, NFR-1, NFR-2
- **Touches:** `playwright.config.ts`, `conductor/tech-stack.md`, `README.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`
- **Status:** verified

- [x] **P3.T1: Dummy unreachable backend default** — covers: FR-4 (closed-port URL, comment updated, env override honored)
- [x] **P3.T2: Missing-env evidence** — covers: FR-5, AC-4 (import still throws without `VITE_CONVEX_URL`)
- [x] **P3.T3: Doc sync + full gates incl. e2e** — covers: AC-1, AC-5

## Phase R1: Review Fixes (round 1)

- **Goal:** Resolve review round-1 findings F1–F6 (see `review.md`): carry degraded/loaded loader results through SSR hydration for all public routes and home sections, bound home queries, fix slug cache poisoning, seed TagCloud, add boundary reset, named props interfaces
- **Depends on:** Phase 3
- **Covers:** F1, F2, F3, F4, F5, F6
- **Touches:** `src/routes/blog.index.tsx`, `src/routes/blog.$slug.tsx`, `src/routes/projects.index.tsx`, `src/routes/projects.$slug.tsx`, `src/routes/skills.tsx`, `src/routes/uses.tsx`, `src/routes/index.tsx`, `src/components/features/home/SkillsSection.tsx`, `src/components/features/home/ProjectsSection.tsx`, `src/components/features/home/BlogSection.tsx`, `src/components/features/home/HomeSectionErrorBoundary.tsx`, `src/components/features/TagCloud.tsx`, reading components of the six loaders, `src/components/features/about/ProfileSection.tsx`, `src/components/features/about/ExperienceSection.tsx`, `src/components/features/about/EducationSection.tsx`, `src/routes/__tests__/loader-degradation.test.tsx`, `src/routes/__tests__/home-degradation.test.tsx`, `e2e/public-pages.spec.ts` (strengthening assertions only)
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`
- **Status:** verified

- [x] **R1.T1: Hydration carry for six loaders** — covers: F1 (loader data → `initialData` per reading component, about pattern)
- [x] **R1.T2: Bound home queries + carry results** — covers: F2 (parallel bounded `degradeQuery` in home loader; sections + terminal read loader data)
- [x] **R1.T3: Boundary reset on recovery** — covers: F3
- [x] **R1.T4: Slug degraded-null cache fix** — covers: F4 (twice-call + recovery tests for both slug routes)
- [x] **R1.T5: TagCloud degradation** — covers: F5 (seed `[]` + carry, or empty-rendering boundary)
- [x] **R1.T6: Named props interfaces** — covers: F6

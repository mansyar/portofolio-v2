# Add public resume page — Implementation Plan

> **Branch:** `feat/20261215-add-resume-page`
> **Base:** `main` @ `0044f60ffb41d228c94e9108eb08662c7b24dfcb`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Resume route + certifications section

- **Goal:** `/resume` renders profile, experience, education, skills, certifications, and the PDF button with data present, and resolves to defined empty states with all queries rejecting
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, AC-1, AC-2
- **Touches:** `src/routes/resume.tsx`, `src/components/features/resume/CertificationsSection.tsx`, `src/routes/__tests__/resume-page.test.tsx`, `src/routes/__tests__/loader-degradation.test.tsx`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified
- **Result:** `/resume` renders profile, experience, education, certifications, skills and the single PDF button; all five queries degrade to defined empty states.
- **Checkpoint:** `51c3d3c`
- **Evidence:** `conductor/tracks/20261215-add-resume-page/verification/phase-1.md`

- [x] **P1.T1: `/resume` route with degrading loader** — covers: FR-1, FR-2
  - [x] **P1.T1.1: Route file composes Seo, ProfileSection, ExperienceSection, EducationSection, SkillsGrid, CertificationsSection, DownloadResumeButton**
  - [x] **P1.T1.2: Loader uses degradeQuery for the five queries and returns loader data for SSR hydration**
- [x] **P1.T2: CertificationsSection component** — covers: FR-3
  - [x] **P1.T2.1: Renders visible certifications; defined empty-state copy when none**
- [x] **P1.T3: Resume unit + degradation tests** — covers: AC-1, AC-2
  - [x] **P1.T3.1: Page renders all sections with data; degraded loader resolves and renders empty states**
  - [x] **P1.T3.2: Extend loader-degradation coverage to the resume route**

## Phase 2: Navigation, palette, sitemap

- **Goal:** Resume sits between About and Skills in header/mobile nav and palette page entries; sitemap lists `/resume`; pinned tests updated
- **Depends on:** Phase 1
- **Covers:** FR-4, AC-3
- **Touches:** `src/lib/nav-destinations.ts`, `convex/sitemap.ts`, `src/lib/__tests__/nav-destinations.test.ts`, `src/components/layout/__tests__/mobile-nav.test.tsx`, `src/components/command-palette/__tests__/entries.test.ts`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test`
- **Status:** verified
- **Result:** `Resume` sits between `About` and `Skills` in `NAV_DESTINATIONS` (8 total) and therefore in the header row, mobile panel and palette page entries; `/resume` is in the sitemap `staticRoutes`; nav, mobile, palette and a11y pins updated to 8.
- **Checkpoint:** `af99c0f`
- **Evidence:** `conductor/tracks/20261215-add-resume-page/verification/phase-2.md`

- [x] **P2.T1: Add Resume destination and sitemap route** — covers: FR-4
  - [x] **P2.T1.1: `NAV_DESTINATIONS` gains `{ name: "Resume", path: "/resume" }` after About**
  - [x] **P2.T1.2: `staticRoutes` in `convex/sitemap.ts` includes `/resume`**
- [x] **P2.T2: Update pinned tests** — covers: AC-3
  - [x] **P2.T2.1: nav-destinations (length 8), mobile-nav, and palette entries tests reflect Resume**

## Phase 3: E2E coverage and full gates

- **Goal:** `/resume` covered in e2e against the dummy backend and reachable from header nav; all gates green
- **Depends on:** Phase 2
- **Covers:** FR-5, FR-6, AC-4, AC-5, AC-6, NFR-1, NFR-2, NFR-3, NFR-4
- **Touches:** `e2e/public-pages.spec.ts`, `e2e/navigation.spec.ts`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`
- **Status:** verified
- **Result:** `/resume` e2e covers structural markers and degraded empty states, header navigation reaches Resume, and the full gate chain (type-check, lint, format:check, unit 83/716, build + e2e 7/7) is green.
- **Checkpoint:** `fb0c1f3`
- **Evidence:** `conductor/tracks/20261215-add-resume-page/verification/phase-3.md`

- [x] **P3.T1: `/resume` e2e spec** — covers: AC-1, AC-2 (structural markers + degraded empty states)
- [x] **P3.T2: Nav e2e reaches Resume** — covers: AC-3 (header link lands on `/resume` with defined heading)

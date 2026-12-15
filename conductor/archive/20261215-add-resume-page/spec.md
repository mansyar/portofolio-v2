# Add public resume page — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Add a dedicated public `/resume` page that renders the owner's resume from CMS data — profile, experience, education, skills, and certifications — with a PDF download button, reusing the existing About section components, `SkillsGrid`, and `DownloadResumeButton`. Expose it in the public navigation and sitemap.

## Problem / Motivation

The product's primary path is recruiter credibility (home → about → resume → projects), and `docs/PROGRESS.md` Phase 10 lists a dedicated `/resume` page as a high-priority gap. Today resume data is only visible on `/about` (no skills, no certifications) with the PDF button buried in the profile section; there is no shareable `/resume` URL to send to a recruiter or list in the sitemap.

## Goals & Success Metrics

- **Goal:** A recruiter-facing `/resume` URL renders complete CMS resume content and offers the PDF download, discoverable from the header nav, command palette, and sitemap.
- **Metric:** `/resume` renders all five sections with data present and degrades cleanly without a backend; unit + e2e tests cover it; full gates green (`pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`).

## Scope

### In Scope

- New public route `src/routes/resume.tsx` rendering `ProfileSection`, `ExperienceSection`, `EducationSection`, `SkillsGrid`, a certifications section, and `DownloadResumeButton`.
- Loader using `degradeQuery` for profile/experiences/education/certifications/skills, returning loader data for SSR hydration.
- A certifications display section (renders visible certifications; empty state when none).
- Add `Resume` to `NAV_DESTINATIONS` between About and Skills; add `/resume` to `convex/sitemap.ts` `staticRoutes`.
- Update pinned tests affected by the new destination/route (nav-destinations, mobile-nav, palette entries, loader-degradation, e2e public-pages).
- New unit tests for the resume route and its degradation.

### Out of Scope

- Changes to About page, PDF template (`ResumeDocument.tsx`), resume schema, or admin.
- Project case studies and any other Phase 10 item.
- Phase 11 shortcuts / view transitions.
- Backend or deploy configuration changes.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | `/resume` route renders profile, experience, education, skills, and certifications from CMS data (reusing existing About section components, `SkillsGrid`, `DownloadResumeButton`) | must |
| FR-2 | The route loader uses `degradeQuery` for the five queries and returns loader data so sections hydrate from SSR without a reachable backend | must |
| FR-3 | A certifications section renders visible certifications when present and defined empty-state copy when none | must |
| FR-4 | `Resume` is added to `NAV_DESTINATIONS` between About and Skills (8 total), automatically feeding header desktop/mobile and command palette page entries; `/resume` is added to the sitemap `staticRoutes` | must |
| FR-5 | `/resume` includes `<Seo>` title/description and the PDF `DownloadResumeButton`, following route-surface/seo-surface conventions | must |
| FR-6 | Tests pinning nav destinations, palette page entries, loader degradation, and public e2e pages are updated for `/resume`; new unit tests cover resume section rendering and degradation | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | With the backend unreachable, `/resume` renders its shell and defined empty states (consistent with #48 degradation); e2e passes against the dummy backend |
| NFR-2 | Reuse existing components and the existing `DownloadResumeButton`; no duplicated PDF or styling logic |
| NFR-3 | Semantic heading structure (page heading + section headings); no new a11y violations |
| NFR-4 | No production config, backend, schema, or deploy changes |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | With CMS data present, `/resume` renders profile, experience, education, skills, certifications, and the PDF download button | FR-1, FR-3, FR-5 |
| AC-2 | With all queries rejecting, `/resume` loader resolves (no reject) and the page renders defined empty states | FR-2, NFR-1 |
| AC-3 | Header desktop + mobile nav and command palette list Resume between About and Skills; sitemap includes `/resume` | FR-4 |
| AC-4 | route-surface and seo-surface tests pass for the new route (Seo present) | FR-5 |
| AC-5 | New unit tests cover resume rendering + degradation; existing pinned tests updated | FR-6 |
| AC-6 | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e` green | NFR-1, NFR-2, NFR-3, NFR-4 |

## Edge Cases

- No profile row: heading falls back to "Full Name" (matches About behavior) rather than crashing.
- Empty collections (experience, education, skills, certifications): defined empty-state copy, not blank page.
- Duplicate ProfileSection heading expectations in e2e: the resume page test asserts defined structural markers (h1 + section headings), not live data.
- Nav changes ripple into count assertions (`NAV_DESTINATIONS` length 7→8, palette `PAGE_ENTRIES` length 7→8).

## Dependencies

- **Tracks:** none (uses the merged #48 degradation pattern)
- **External:** none

## Open Questions & Assumptions

- **Assumption:** Certifications need a small new display component (no public certifications component exists; only admin tab + PDF section do).
- **Assumption:** `SkillsGrid` works on `/resume` with `category="all"` and `initialSkills` from loader data.

## References

- `docs/PROGRESS.md` Phase 10 checklist; `conductor/product.md` primary path; `src/routes/about.tsx`; `src/components/features/about/*`; `src/components/features/skills/SkillsGrid.tsx`; `src/components/features/DownloadResumeButton.tsx`; `convex/resume.ts`; `convex/sitemap.ts`; `src/lib/nav-destinations.ts`

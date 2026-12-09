# Complete the ansyar.dev domain migration (fallbacks, env, stored URLs) — Implementation Plan

> **Branch:** `fix/20261210-complete-ansyar-dev-domain-migration`
> **Base:** `main` @ `ff10ac985852d580510d4d472117c781b1f539a2`
>
> Phase states are `pending`, `in_progress`, `verified`, `failed`, or `blocked`.
> Only the primary agent writes this file. Phase subagents report results and the
> primary records them.

## Phase 1: Domain sweep and audit

- **Goal:** Zero `ansyar-world.top` references in runtime code, tests, live
  docs, and built output, with audit evidence recorded.
- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, AC-1, AC-2, AC-3, AC-4, AC-5, AC-6
- **Touches:** `src/lib/site.ts`, `src/routes/sitemap[.]xml.ts`,
  `src/routes/feed[.]xml.ts`, `src/routes/admin/login.tsx`,
  `src/components/analytics/UmamiScript.tsx`,
  `src/components/layout/AdminHeader.tsx`, `convex/lib/http.ts`,
  `convex/lib/welcomeEmail.ts`, `convex/newsletter.ts`, `public/robots.txt`,
  `src/**/__tests__/**`, `convex/__tests__/**`, `README.md`,
  `conductor/product.md`, `conductor/tech-stack.md`, `docs/content-api.md`,
  `.agent/workflows/setup.md`, `.agent/workflows/page.md`,
  `conductor/tracks/20261210-complete-ansyar-dev-domain-migration/verification/phase-1.md`
- **Verification:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build`
- **Status:** verified
- **Result:** verified
- **Checkpoint:** 48ba635
- **Evidence:** conductor/tracks/20261210-complete-ansyar-dev-domain-migration/verification/phase-1.md

- [x] **P1.T1: Runtime fallbacks and emitted surfaces** — covers: FR-1, FR-2
  - [x] **P1.T1.1: Grep-classify every `ansyar-world.top` hit in `src/`, `convex/`, `public/` (runtime vs test vs doc) before editing; confirm the sitemap/feed fallback target against current production env naming (`https://api.ansyar.dev`)**
  - [x] **P1.T1.2: Update origin fallbacks — `src/lib/site.ts`, `convex/lib/http.ts` (canonical origin + comments), `src/routes/sitemap[.]xml.ts`, `src/routes/feed[.]xml.ts`**
  - [x] **P1.T1.3: Update email/analytics/admin strings — `convex/lib/welcomeEmail.ts`, `convex/newsletter.ts` `from:`, UmamiScript `data-domains`, `public/robots.txt`, admin login placeholder and AdminHeader email**
- [x] **P1.T2: Tests and live docs sweep** — covers: FR-3, FR-4
  - [x] **P1.T2.1: Update test fixtures to ansyar.dev — `convex/__tests__/contact.http.test.ts`, `convex/__tests__/contentAuth.test.ts`, `src/routes/__tests__/login.a11y.test.tsx`, `src/components/analytics/__tests__/UmamiScript.test.tsx`, plus any site tests the P1.T1.1 grep surfaces**
  - [x] **P1.T2.2: Update live docs domain lines — `README.md`, `conductor/product.md`, `conductor/tech-stack.md`, `docs/content-api.md`, `.agent/workflows/setup.md`, `.agent/workflows/page.md`; leave `conductor/archive/**`, `docs/PRD.md`, `docs/PROGRESS.md` untouched**
- [x] **P1.T3: Audit evidence and verification** — covers: FR-5, FR-6
  - [x] **P1.T3.1: Record baseline live audit counts (homepage, sitemap, feed, robots.txt) and the stored/public absolute-URL audit conclusion in `verification/phase-1.md`; include a dry-run stored-URL rewrite proposal only if stored old-domain URLs are found (no production mutation)**
  - [x] **P1.T3.2: Run the phase Verification command, confirm zero `ansyar-world.top` hits in built `.output/`, and record the lapse decision plus the manual post-deploy live re-check note**

<!--
The primary appends after acceptance:
**Result:** verified
**Checkpoint:** <short-sha>
**Evidence:** conductor/tracks/20261210-complete-ansyar-dev-domain-migration/verification/phase-1.md
-->

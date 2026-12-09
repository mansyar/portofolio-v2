# Phase 2 Verification — Case-study meta, metrics, and card CTA

- Date: 2026-12-10
- Track: 20261210-add-project-case-study-pages
- Branch: t3/conductor-implement-project-case-study-pages
- Commits: e3f2955 feat(projects): render case-study meta and metrics on detail page; 1bf4605 feat(ui): add Read case study CTA to project card
- Result: PASS

## Verification command

Exact command from the brief, run sequentially in the foreground (PowerShell), each step's exit code recorded:

```
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

| Step | Exit code | Summary |
| --- | --- | --- |
| pnpm type-check | 0 | tsc --noEmit clean |
| pnpm lint | 0 | biome check: 202 files, 21 pre-existing warnings, 0 errors |
| pnpm format:check | 0 | biome check: 21 pre-existing warnings, 0 errors |
| pnpm test | 0 | 60 test files, 279 tests passed (266 baseline + 13 new) |
| pnpm build | 0 | vite client + SSR + nitro build succeeded |

Targeted runs before the full chain: `pnpm test src/components/features/__tests__/ProjectCaseStudyMeta.test.tsx src/components/ui/__tests__/project-card.test.tsx` — 16/16 passed. Scoped biome check over the 8 touched files — pass (only pre-existing `noArrayIndexKey` warning on the route's existing images map).

## Task status

- P2.T1 — done: `ProjectCaseStudyMeta` created and wired into `src/routes/projects.$slug.tsx` after the outcome section; existing sections and isVisible/404 gating unchanged.
- P2.T2 — done: `ProjectCard` renders a discernible, keyboard-focusable "Read case study" link to `/projects/<slug>` when any narrative field is non-empty after trim; pitch-only cards unchanged.
- P2.T3 — done: new `ProjectCaseStudyMeta.test.tsx` (8 tests); `project-card.test.tsx` extended by 5 tests with existing assertions unchanged.
- P2.T4 — done: this evidence file.

## Acceptance criteria

| Criterion | Evidence |
| --- | --- |
| AC-3 (role/timeline meta row) | Meta tests: role only, timeline only, both, neither. Row renders only when at least one is non-empty after trim; each label shown only with its value. |
| AC-4 (metrics Markdown block) | Meta tests: metrics present renders Markdown (`**50%**` → `50%`), metrics without outcome renders, metrics absent renders nothing. |
| AC-5 (whitespace renders nothing) | Meta test: all-whitespace props return null (empty container). |
| AC-6 (card CTA) | Card tests: CTA with narrative field, CTA with metrics only, no CTA pitch-only, no CTA all-whitespace, href targets the detail route. |

## Seven-project authoring checklist

Authoring only — no production copy was fabricated in this phase. For each slug, decide in the admin form whether it becomes a case study (fill any of fullDescription/challenge/approach/outcome/role/timeline/metrics) or stays pitch-only (leave narrative fields empty):

- [ ] portfolio-v2
- [ ] pediatric-management-system
- [ ] chasing-chapters
- [ ] carbon-sequestration-simulator
- [ ] portfolio-os
- [ ] little-alif
- [ ] gd-tools

## Post-deploy manual-exception note

After deploy, manually open one case-study project (any project with narrative content authored): confirm the ROLE/TIMELINE meta row renders, the METRICS block renders its Markdown, and the project card shows the "Read case study" CTA linking to the detail page. Then open one pitch-only project: confirm no meta row/metrics block and no card CTA. This visual check is the manual exception to the automated-only verification above.

## Manual checks

None beyond the automated tests, except the post-deploy manual exception noted above.

## Deviations

- `src/components/features/projects/ProjectsGrid.tsx`, `src/components/features/home/ProjectsSection.tsx`, `src/components/features/RelatedProjects.tsx` (outside Touches): pass the already-fetched narrative fields (`fullDescription`, `challenge`, `approach`, `outcome`, `metrics`) through to `ProjectCard`. Required because the three queries return full project documents but callers previously dropped those fields, so the new CTA props would never be supplied in production; smallest change that makes P2.T2 reachable.
- `ProjectCaseStudyMeta` imports `MarkdownContent` statically instead of lazily. A lazy import inside the component stayed suspended under Vitest/jsdom (metrics tests timed out on the Suspense fallback). Tradeoff: Rollup now warns that `markdown-content` will not move into its own chunk (it remains inside the split `projects._slug` route chunk); build passes. The route file itself still lazy-imports `MarkdownContent` for its other sections.
- Card href assertion (`toContain("/projects/")`) instead of exact `/projects/test-project`: without a RouterProvider, TanStack Link renders the unresolved route pattern; the repo has no router-harness precedent in tests. Production routing interpolates `slug` as before.
- File-level `biome-ignore-all lint/a11y/useValidAriaRole` in the meta test: `role` is a content prop (job role), not an ARIA role attribute; Biome flags string-literal props named `role`.

## Blockers

None.

## Primary verification

Primary verified 2026-12-10: guard `ok: true` / `can_squash: true`;
independent spot re-run `pnpm vitest run src/components/features/__tests__/ProjectCaseStudyMeta.test.tsx src/components/ui/__tests__/project-card.test.tsx` — 2 files, 16 tests passed, exit 0. Caller-wiring deviations accepted as smallest-necessary (CTA unreachable in production without them).

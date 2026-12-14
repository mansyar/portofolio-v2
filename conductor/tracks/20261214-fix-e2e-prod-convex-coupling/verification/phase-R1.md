# Phase R1 — Review Fixes round 1 (F1–F6)

Track `20261214-fix-e2e-prod-convex-coupling`, branch
`fix/20261214-fix-e2e-prod-convex-coupling`, base `60aa206`.
Code commit: `4a3dcb0` (`fix(conductor): Resolve review findings F1-F6 for
track '20261214-fix-e2e-prod-convex-coupling'`).

## Findings resolved

### F1 (High) — loader results now reach the client on all six routes

Root cause: only `about` returned loader data to the client (`initialData`).
The other six loaders seeded only the server/router cache, so on a direct SSR
load with a disconnected client the reading components re-suspended forever
(empty cache + never-settling `queryFn`).

Fix (bounded per-route about pattern, no global dehydration in
`src/router.tsx`): each loader returns its data; the reading component spreads
`initialData` only when `!== undefined`, so connected real data still wins and
the happy path is unchanged.

- `blog.index` → `{ listing, tags }`; `BlogContent` accepts `initialListing`,
  `TagCloud` accepts `initialTags`.
- `blog.$slug` → `{ post, degraded }`; detail reads `initialPost`.
- `projects.index` → `{ projects }`; `ProjectsGrid` accepts `initialProjects`.
- `projects.$slug` → `{ project, degraded }`; detail reads `initialProject`.
- `skills` → `{ skills }`; `SkillsGrid` accepts `initialSkills`.
- `uses` → `{ items }`; `UsesContent` accepts `initialItems`.

Tests (`src/routes/__tests__/loader-degradation.test.tsx`): empty-cache +
never-settling `queryFn` hydration tests per route rendering the reading
component with the captured loader result; happy-path test proves real cached
data wins over `initialData`; genuine slug `null` (non-degraded) still throws
`notFound()`.

### F2 (High) — home loader bounded

Root cause: the home loader prefetched without awaiting, so never-settling
client queries suspended sections forever and the boundary never fired.

Fix: the loader now `Promise.all`s three parallel `degradeQuery` calls
(existing 2000ms default; worst case ~2s bounded) and returns
`{ skills, featuredProjects, recentPosts }`. `SkillsSection` /
`ProjectsSection` / `BlogSection` take `initialSkills` / `initialProjects` /
`initialPosts`; `TerminalSessionWithData` takes `initialProjects`. The static
shell still streams first (hero untouched).

Tests (`src/routes/__tests__/home-degradation.test.tsx`): loader-bound test
(resolves degraded under rejecting/never-settling clients within the bound)
and never-settling render asserting "No skills found." /
"No featured projects found." / "No blog posts found." plus the terminal
`projects={[]}` fallback with the shell intact.

### F3 (Medium) — home boundary reset on recovery

Root cause: `HomeSectionErrorBoundary` held `hasError` forever until remount.

Fix: the boundary accepts `resetKeys` (shallow `Object.is` comparison in
`getDerivedStateFromProps` clears `hasError`), and the new exported
`useHomeSectionRecoveryKey(queryKey)` hook subscribes to the query cache and
bumps a revision when the matching query succeeds with `data !== undefined`
(Convex recovery arrives as a cache push, which a pure
`QueryErrorResetBoundary` cannot observe while the child is unmounted).
Wired into all three sections and the terminal.

Test: recovery without remount — errored section replaced by real content
when the section query recovers.

### F4 (Medium) — slug cache poisoning fixed

Root cause: slug loaders seeded `null` under the router's
`staleTime: Infinity`; TanStack `ensureQueryData` returns any cached value
(`null` included) without refetching, so a second loader call mistook the
cached degraded fallback for a genuine `null` and threw `notFound()`.
Note: `staleTime: 0` alone does not fix this — `ensureQueryData` only fetches
when the cache lacks the key entirely.

Fix: in both slug loaders, when `getQueryData(key) === null` the entry is
removed with `removeQueries({ queryKey, exact: true })` before `degradeQuery`
(also passing `staleTime: 0`); the loader then throws `notFound()` only when
the result is null **and** not degraded.

Tests: each slug loader called twice on one rejecting client resolves degraded
both times (no `notFound`); after flipping the `queryFn` to return a real
record the loader resolves the real data. Both slugs covered.

### F5 (Medium) — TagCloud seeded

Root cause: `TagCloud` (`api.blog.getTagsWithCounts`) was unseeded with no
boundary; a rejecting backend took the whole blog index to the route error
fallback.

Fix: the `blog.index` loader seeds tags via parallel `degradeQuery` with an
`[]` fallback and carries them through hydration (`initialTags`); no
boundary needed because the query always has data. Existing
`blog-index-prefetch.test.tsx` updated to assert both bounded loads (listing
key + tags key) — strengthened, not weakened.

Test: rejecting-client blog index render asserts "No posts found." and no
route error fallback (`Oops! Something went wrong` absent).

### F6 (Low) — named props interfaces

`ProfileSectionProps`, `ExperienceSectionProps`, `EducationSectionProps`, and
the home `*SectionViewProps` / `TerminalSessionWithDataProps` interfaces
replace inline anonymous prop types, per the project style guide.

## E2E (additions only)

`e2e/public-pages.spec.ts` strengthened with empty-state text assertions on
direct loads: home "No skills found." / "No featured projects found." /
"No blog posts found.", about "No experience data found." /
"No education data found.", projects "No projects found.", blog
"No posts found.". No existing assertion removed or weakened; no Playwright
timeout changes.

## Verification runs

Environment: `VITE_CONVEX_URL` verified UNSET before each chain run.
Chain (exact): `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm test:e2e`

| Run | Exit | Result |
| --- | --- | --- |
| Attempt 1 | 1 | type-check, lint (21 pre-existing warnings), format:check passed; `pnpm test` failed with 8 failures in `blog-index-prefetch.test.tsx`: `expected "ensureQueryData" to be called 1 times, but got 2 times` (loader now also seeds tags per F5). Chain stopped before e2e. Fix: test now asserts both calls (listing key + `getTagsWithCounts` key). Targeted re-run: 12/12 passed. |
| Attempt 2 | 0 | type-check passed; lint passed (21 pre-existing warnings, 1 info); format:check passed; unit tests 82 files / 712 passed; e2e 6 passed. |

Full tree committed in two commits (code `4a3dcb0`, then this evidence-only
commit); working tree clean afterwards.

## Files changed (code commit `4a3dcb0`, 23 files)

- Routes: `src/routes/index.tsx`, `src/routes/blog.index.tsx`,
  `src/routes/blog.$slug.tsx`, `src/routes/projects.index.tsx`,
  `src/routes/projects.$slug.tsx`, `src/routes/skills.tsx`,
  `src/routes/uses.tsx`
- Components: `src/components/features/home/{Skills,Projects,Blog}Section.tsx`,
  `src/components/features/home/HomeSectionErrorBoundary.tsx`,
  `src/components/features/blog/BlogContent.tsx`,
  `src/components/features/TagCloud.tsx`,
  `src/components/features/projects/ProjectsGrid.tsx`,
  `src/components/features/skills/SkillsGrid.tsx`,
  `src/components/features/uses/UsesContent.tsx`,
  `src/components/features/about/{Profile,Experience,Education}Section.tsx`
- Tests: `src/routes/__tests__/loader-degradation.test.tsx`,
  `src/routes/__tests__/home-degradation.test.tsx`,
  `src/routes/__tests__/blog-index-prefetch.test.tsx`, `e2e/public-pages.spec.ts`

Guardrails honoured: no new dependencies, admin routes and
`src/lib/convex/client.ts` untouched, dummy default `http://127.0.0.1:9`
unchanged, happy path unchanged (real data wins over `initialData`; genuine
slug `null` still 404s).

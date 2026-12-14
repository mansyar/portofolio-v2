# Review — 20261214-fix-e2e-prod-convex-coupling

- **Track:** 20261214-fix-e2e-prod-convex-coupling (Decouple e2e tests from production Convex)
- **Type:** bug
- **Branch:** `fix/20261214-fix-e2e-prod-convex-coupling`
- **Range:** `a4af49d6423aab5617feba89243a3fdfa4fc5a2f..6734a10` (large volume: per-phase checkpoint ranges + cross-phase pass; `conductor/` excluded from code diff)
- **Date:** 2026-12-14
- **Verdict:** BLOCK (round 1) → **PASS WITH FINDINGS (round 2, final)**

## Round 2 (delta re-review, `60aa206..58eb064` + primary N1 fix `1d28820`)

Fresh reviewer session, delta range only. Dispositions, each citing new-code
`file:line` and proving tests:

- **F1 Fixed** — all six remaining loaders return loader data carried as
  `initialData` (spread only when `!== undefined`); never-settling
  empty-cache hydration tests + live-wins test prove no shadowing.
- **F2 Fixed** — home loader runs three bounded `degradeQuery` calls in
  parallel and returns `{skills, featuredProjects, recentPosts}`; sections
  and terminal consume `initial*`.
- **F3 Fixed** — boundary `resetKeys` + `useHomeSectionRecoveryKey` cache
  subscription; recovery-without-remount test.
- **F4 Fixed** — slug loaders `removeQueries({exact:true})` cached null
  before `degradeQuery`; `notFound()` only on genuine null; twice-call +
  recovery tests.
- **F5 Fixed** — TagCloud seeded via parallel `degradeQuery([])` +
  `initialTags`; rejecting-client test.
- **F6 Fixed (delta scope)** — named props interfaces in changed lines.

New findings from the delta:

- **N1 (Low, `src/routes/index.tsx:33-52`) — fixed by primary** (`1d28820`):
  loader comment corrected to state the bounded ≤2s pending trade-off
  instead of claiming the shell streams untouched. Full chain re-run green
  on the final state (712 unit, 6/6 e2e).
- **N2 (Low, `HomeSectionErrorBoundary.tsx:34-47`) — deferred**:
  `useHomeSectionRecoveryKey` resubscribes per render (fresh key arrays).
  Churn only, no correctness impact. A ref-stabilized subscription was
  attempted post-review and reverted after it looped in tests (stable
  subscription keeps receiving cache events after each boundary reset);
  filed as debt issue #50 with the loop-safe fix sketch.

Requirements FR-2, FR-3, AC-1, AC-3, NFR-1, NFR-2 moved to covered in round
2; all other rows unchanged. No new Critical/High/Medium.

## Summary

Rejecting-query degradation and the e2e shell headings pass, but the
never-settling disconnected-backend path behind the bounded race and the
about-only `initialData` remedy is not carried through SSR hydration for the
other six loaders or the home sections, so FR-2 and FR-3 are only partially
met. Two High findings block; three Medium and one Low ride the same fix
phase.

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| Static | `pnpm type-check` | pass (exit 0) | `verification/integrated.md` (reused; no code changed since `6734a10`) |
| Static | `pnpm lint` | pass (0 errors; 21 pre-existing warnings) | `verification/integrated.md` |
| Static | `pnpm format:check` | pass | `verification/integrated.md` |
| Unit | `pnpm test` | pass — 82 files / 698 tests | `verification/integrated.md` |
| Browser | `pnpm test:e2e` | pass — 6/6 specs (dummy backend) | `verification/integrated.md` |
| Coverage floor | `vite.config.ts:74-75` | unchanged 59 lines / 47 functions | read directly |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1, P3 rework | loader-degradation tests 101-171 | covered |
| FR-2 | P1.T2, R1.T1/T4/T5 | loader-degradation tests (hydration, slug recovery, TagCloud) | covered (round 2) |
| FR-3 | P2.T1, R1.T2/T3 | home-degradation tests (never-settle, recovery) | covered (round 2) |
| FR-4 | P3.T1 | `playwright.config.ts:25-32`, integrated run | covered |
| FR-5 | P3.T2 | `client.test.ts:9-17` | covered |
| NFR-1 | P3.T1 | integrated run (env unset → dummy) | covered |
| NFR-2 | P1.T1, P2.T1, R1 | live-wins-over-initialData test; 712 unit | covered (round 2) |
| NFR-3 | P3.T2 | `client.test.ts`, floor unchanged | covered |
| AC-1 | P3.T1/T3, R1 | e2e 6/6 + hydration tests | covered (round 2) |
| AC-2 | P1.T3 | loader tests 174-272 | covered |
| AC-3 | P2.T2, R1.T2 | home tests (never-settle empty states) | covered (round 2) |
| AC-4 | P3.T2 | client test | covered |
| AC-5 | P3.T3 | `vite.config.ts:74-75` | covered |

## Findings

### F1 — High — hydration gap for six loaders (`src/routes/projects.index.tsx:13-15`)

Only about carries its result to the client (`about.tsx` loader data →
`initialData`). The other six loaders only seed the server query cache; with
no query dehydration wired, a disconnected client's never-settling query
re-suspends the reading components (ProjectsGrid, SkillsGrid, UsesContent,
BlogContent, slug details) to skeletons after hydration on direct SSR loads.
E2E headings sit outside those boundaries, so 6/6 green does not detect it.
**Fix:** return each `degradeQuery` result as loader data and pass it as
`initialData` to the reading component (about pattern), or wire query
dehydration globally. **Requirement:** FR-2. **Test gap:** extend the about
empty-cache/never-settling hydration test to blog.index, blog.$slug,
projects.index, projects.$slug, skills, uses.

### F2 — High — home queries unbounded (`src/routes/index.tsx:19-30`)

Home loader prefetches without await/degrade/timeout; `HomeSectionErrorBoundary`
only catches rejections, which a never-settling disconnected query never
produces, so the suspense sections suspend indefinitely (boundary fallbacks
never render). Home test only exercises a rejecting queryFn. **Fix:** bound
the home prefetch with `degradeQuery` and carry results to sections as
loader data/`initialData` (about pattern), keeping the shell prompt.
**Requirement:** FR-3. **Test gap:** never-settling-query home test asserting
the three empty states + terminal fallback.

### F3 — Medium — boundary has no reset (`HomeSectionErrorBoundary.tsx:19-31`)

Once `hasError` is set, children stay unmounted behind the fallback for the
mount's life even if the backend recovers. **Fix:** reset when the underlying
query recovers (`QueryErrorResetBoundary` integration or `resetKeys`).
**Requirement:** FR-3/NFR-1. **Test gap:** recovery test without remount.

### F4 — Medium — slug cache poisoning (`src/routes/blog.$slug.tsx:25-34`)

Degraded slug loads seed `null` into the cache under `staleTime: Infinity`;
a second loader call returns the cached null as a successful fetch
(`degraded=false`) and throws `notFound()`. Page flips from "Post
unavailable" to 404 on revisit and cannot recover. Same pattern in
`projects.$slug.tsx`. **Fix:** force refetch for slug loaders or mark seeded
fallbacks so they are not mistaken for genuine nulls. **Requirement:** FR-2.
**Test gap:** call each slug loader twice on one client (reject, then
recover).

### F5 — Medium — TagCloud unseeded (`src/routes/blog.index.tsx:69-73`)

`TagCloud` reads `api.blog.getTagsWithCounts` via its own `useSuspenseQuery`
with no loader seeding and no error boundary; a rejecting backend bubbles to
the route error fallback and replaces the degraded blog page. **Fix:** seed
via `degradeQuery` with `[]` fallback + hydration carry, or wrap in an
empty-rendering boundary. **Requirement:** FR-2. **Test gap:** rejecting
client renders blog index without route error fallback.

### F6 — Low — inline props types (`ProfileSection.tsx:9-13` et al.)

New `initial*` props (and home `*SectionView` props) use inline object types
against `code_styleguides/project.md` ("Props are explicit interfaces").
**Fix:** named props interfaces. **Requirement:** style guide.

## Plan compliance

All phases verified with evidence; tasks checked against the diff. Deviations
(home error boundary, missing-env test, `retry:false` + bounded race, about
hydration remedy) were recorded in phase evidence and are the direct subject
of F1/F2. No task silently dropped; no scope creep beyond recorded deviations.

## Out of scope

Admin routes, local Convex backend, the import-time missing-env throw,
backend/schema changes — untouched, per spec.

## Debt

F1–F6 fixed in Review Fixes Phase R1 and confirmed in round 2; N1 fixed by
primary post-review (`1d28820`). N2 deferred as debt issue #50
(`https://github.com/mansyar/portofolio-v2/issues/50`).

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | BLOCK | 0 | 2 | 3 | 1 | — |
| 2 | PASS WITH FINDINGS | 0 | 0 | 0 | 2 (N1, N2) | F1–F6; N1 by primary; N2 deferred (#50) |

## Doc sync

Pending at review time. `conductor/tech-stack.md` and `README.md`
production-default statements were already synced in P3.T3 (dummy default);
`product.md`/`workflow.md` carry no contradicting statement. No
`conductor fix-check` binary exists in this repo.

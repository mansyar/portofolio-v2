# Phase 1 Verification — Shared a11y harness + migration

- Track: 20261212-consolidate-a11y-tests (Consolidate a11y test harness and trim implementation-detail assertions)
- Phase: 1 — Shared a11y harness + migration
- Date: 2026-12-12
- Branch: refactor/20261212-consolidate-a11y-tests
- Base commit: d7deb33dcadd06affc5887193d580061a7c566cc
- Head commit: 051c68b (P1.T2); P1.T1: 38c57dd
- Result: verified

## Commands

| Layer | Command | Exit | Summary |
|---|---|---|---|
| Type check | `pnpm type-check` (in verification chain) | 0 | `tsc --noEmit` clean |
| Lint | `pnpm lint` (in verification chain) | 0 | Biome check clean; 21 pre-existing warnings and 1 biome.json schema-version info note, unchanged from base |
| Format | `pnpm format:check` (in verification chain) | 0 | No format errors; same 21 pre-existing warnings / 1 info |
| Test | `pnpm test` (in verification chain) | 0 | Vitest: 79 test files passed, 679 tests passed (40.47s) |

Verification command run exactly as specified: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` (exit 0).
An earlier `pnpm format:check` run failed on 3 files (`src/test-utils/a11y-harness.tsx`,
`src/routes/__tests__/admin-blog.a11y.test.tsx`, `src/routes/__tests__/admin-blog-taxonomy.a11y.test.tsx`);
all were hand-formatted to Biome style and the re-run passed.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
|---|---|---|---|
| FR-1 | One shared harness module provides the common a11y scaffolding; all 19 a11y suites import it; no per-file duplicate scaffolding outside documented exceptions | `src/test-utils/a11y-harness.tsx` (commit 38c57dd); all 19 `src/**/*.a11y.test.tsx` files import from it (grep for `a11y-harness` matches in all 19 suites). Per-suite duplication check: grep across `src/**/*.a11y.test.tsx` finds no `ConvexClient` construction, no `ConvexProvider`, no `QueryClient`, no inline `vi.mock("convex/react", () => ({...}))` object factories, no inline router-mock object factories, and no per-suite `as unknown as { mockReturnValue }` cast blocks. Each suite's `vi.mock(...)` call itself remains in the suite file (Vitest hoisting requirement) but delegates to a harness factory. Documented stay-local exceptions (suite-specific stubs, not scaffolding): `sonner` mock in share-buttons, generated `api` mock in messages-inbox, empty `admin.css` mock and AdminSidebar/AdminHeader stubs in admin-layout, RichTextEditor stub in blog-post-form, Seo stub in newsletter-unsubscribe. These are documented in the harness header comment. | Pass |
| FR-2 | A11y assertions preserved through the migration with identical outcomes | Only scaffolding moved: mock factories, `beforeEach` reset stubs, and render/mocks casts consolidated; every assertion line unchanged. Full suite green: 679/679 tests passed, including the skill-form smoke migration (2/2) before rollout. | Pass |
| AC-1 | All 19 a11y suites pass using the shared harness | `pnpm test` exit 0 — 79 files / 679 tests passed (includes all 19 a11y suites). | Pass |
| AC-2 | No per-file ConvexClient/router/provider scaffolding duplication remains, except documented per-suite exceptions | Same grep evidence as FR-1: no suite constructs ConvexClient/ConvexProvider/QueryClient or duplicates convex/router/auth/toast mock factories outside the harness. Remaining local mocks are the documented suite-specific stubs listed under FR-1. | Pass |

## Harness API (`src/test-utils/a11y-harness.tsx`)

- `renderA11y(ui, options?)` — pass-through to Testing Library `render`.
- Re-exports: `screen`, `fireEvent`, `within`, `waitFor`.
- `asMock(fn)` — returns a typed `{ mockReturnValue }` control (single justified cast).
- `resetMockReturns(stubs)` — `vi.clearAllMocks()` then applies per-hook return values; clear keeps factory implementations, matching prior per-suite `beforeEach` behavior.
- Mock components: `MockLink` (simple anchor), `MockForwardingLink` + `MockForwardingLinkProps` (forwards `className`/`aria-current`), `MockOutlet`.
- Factories for suite `vi.mock` calls: `convexReactMock({ useQuery, useMutation, useAction, useConvexAuth })`, `routerMock({ createFileRoute, link: "simple" | "forwarding", outlet, useLocation, useRouter, useRouterState })`, `useAuthMock()`, `useToastMutationMock()`.
- `routeComponent(route)` — extracts `.component` from a mocked `createFileRoute` result (justified cast).

## Evidence paths

- Harness: `src/test-utils/a11y-harness.tsx`
- Migrated suites: the 19 `src/**/*.a11y.test.tsx` files (see FR-1 evidence)
- This report: `conductor/tracks/20261212-consolidate-a11y-tests/verification/phase-1.md`

## Deviations

None. All changes stayed within Touches (`src/test-utils/a11y-harness.tsx`, `src/**/*.a11y.test.tsx`); the harness format fixes were folded into the P1.T2 commit.

## Notes

- Reality check against the spec text: no a11y suite constructed ConvexClient/ConvexProvider/QueryClient directly. The actual duplicated scaffolding was per-suite `vi.mock` factories for `convex/react`, `@tanstack/react-router`, `use-auth`, and `use-toast-mutation`, plus repeated mock-cast blocks and `beforeEach` reset patterns — all of which now live in the harness.
- Suites without a local router mock continue to rely on the partial `@tanstack/react-router` mock in `vitest.setup.tsx`; suites with a local router mock override it entirely via `routerMock(...)` options preserving their exact prior mock surface.
- Each suite's existing `vi.mock` path strings were preserved exactly (e.g. `../../hooks/use-toast-mutation` in features suites).
- Tooling: `pnpm format` was not used; files were hand-formatted to Biome style (double quotes, semicolons, LF, line width 100, trailing commas es5, arrow parens always) so `pnpm format:check` passes.
- The 21 lint/format warnings and the biome.json schema-version info note are pre-existing at base `d7deb33` and unchanged by this phase.

## Primary verification (orchestrator)

- Re-ran the full chain independently at `a49d750`: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` — exit 0; Vitest 79 files / 679 tests passed.
- `phase_guard.py` is not present in this repo (no `scripts/conductor/phase_guard.py` on disk); manual guard checks instead: working tree clean before verification; diff vs `d7deb33` is exactly the 19 a11y suites + `src/test-utils/a11y-harness.tsx` + this evidence file (all inside Phase 1 Touches); no conductor state files, no secrets in the diff.
- Accepted: deviations [] (none).

# Phase 1 Verification — Quick wins, docs, and hygiene

- **Track:** 20261210-burn-down-tech-debt-issues
- **Phase:** 1
- **Date:** 2026-12-10
- **Branch:** chore/20261210-burn-down-tech-debt-issues
- **Base:** 33de5c489224cebb6c12b6e3ca9ffe0fc79dcde1
- **Head (pre-evidence):** f3c5cb2e923dab88e141a95856bc3992ad69b706 (this evidence file is committed on top)
- **Result:** verified

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean (run as part of the exact chain below) |
| static | `pnpm lint` | 0 | `biome check .` — 21 pre-existing warnings in untouched files (`noArrayIndexKey`, `useOptionalChain`, `noNonNullAssertion`); no new warnings in touched files; no errors |
| static | `pnpm format:check` | 0 | `biome check .` clean |
| unit | `pnpm test` | 0 | 60 test files passed, 280 tests passed (includes the new desktop-row test) |

Exact verification, run foreground as one chain: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` — exit 0.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-2 | Docs reconciled: tech-stack coverage row matches `vite.config.ts` and names it source of truth; workflow thresholds match the enforced floor; PROGRESS header makes no Phase-9-current claim; index.md notes say v2.3 | Grep: `conductor/tech-stack.md:134` — "ratcheting gate at 40% lines / 30% functions enforced by `vite.config.ts`, which is the source of truth"; `:148` policy paragraph states the same floor; `vite.config.ts:48-51` thresholds are lines 40 / functions 30. `conductor/workflow.md:42-43` config block now `lines: 40` / `functions: 30` (was 29/21; the prose section already stated 40/30). `docs/PROGRESS.md:3-5` header now reads "Last Updated: December 10, 2026 / Current State: Post-v1.4 maintenance — see the Changelog below…" with no Phase-9-current claim. `conductor/index.md:40,42` both agent notes now "Template v2.3." (matches `.opencode/agents/conductor-phase.md` and `conductor-reviewer.md` v2.3 headers) | pass |
| AC-5 | `.animate-fade-in` defined with the existing keyframes and reduced-motion override intact; home container renders with the class | `src/styles/variables.css:75-77` defines `.animate-fade-in { animation: fade-in 300ms ease-out; }` using the existing `@keyframes fade-in`; the `@media (prefers-reduced-motion: reduce)` block still sets `animation: none` for `.animate-fade-in` and `.animate-scanline`. `src/routes/index.tsx:31` already applies `animate-fade-in` and needed no change | pass |
| AC-6 | Desktop header test: active destination link carries `aria-current="page"` and active styling in the desktop row | `src/components/Header.tsx` desktop row already consumed `isActiveDestination`; added `aria-current={isActive ? "page" : undefined}` so it matches the mobile panel. New test "marks the active destination in the desktop row with the same semantics" in `src/components/layout/__tests__/mobile-nav.test.tsx` renders at `/projects/ansyar-world`, resolves the desktop `navigation` landmark, and asserts exactly one `aria-current="page"` link (Projects) carrying the active-styling classes (`text-(--color-ubuntu-orange)`, `border`). Full suite: 280 tests passed | pass |
| AC-7 | The three listed branches are absent locally and remotely; `backup/local-main-before-reconcile` still exists | See branch inventory below; verified with `git branch -a` and `git ls-remote --heads origin` after deletion | pass |

## Branch inventory (P1.T4)

Before:

- Local: `backup/local-main-before-reconcile`, `chore/20261210-burn-down-tech-debt-issues` (current), `feat/20261027-agent-content-api`, `fix/20261027-public-mobile-navigation`, `main`, `t3/ansyar-dev-domain-migration`, `t3/burn-down-tech-debt-issues`
- Remote (`origin`): `main`, `feat/20261027-agent-content-api`, `fix/20261027-public-mobile-navigation` (candidates `t3/ansyar-dev-domain-migration` and `backup/local-main-before-reconcile` were local-only)
- Worktrees: main repo root on `main`, one detached, this checkout on `chore/…` — none of the deletion candidates checked out

Actions: `git branch -D feat/20261027-agent-content-api fix/20261027-public-mobile-navigation t3/ansyar-dev-domain-migration` (exit 0), then `git push origin --delete feat/20261027-agent-content-api fix/20261027-public-mobile-navigation` (exit 0; both remote branches deleted).

After:

- Local: `backup/local-main-before-reconcile` (untouched), `chore/20261210-burn-down-tech-debt-issues`, `main`, `t3/burn-down-tech-debt-issues`
- Remote: `origin/main` only (`git ls-remote --heads origin` returns just `main`)

## Commits

- `bc3f9456479e68c71ccbaaec982f47651fd891f3` — fix(ui): define animate-fade-in utility from existing fade-in keyframes
- `7033ae10e87d616bbf4bfcc1b1e5cd38129f9b03` — fix(a11y): add aria-current active parity to desktop header row
- `f3c5cb2e923dab88e141a95856bc3992ad69b706` — docs(conductor): reconcile coverage floor and stale doc headers

## Deviations

- **Header path:** the phase Touches list `src/components/layout/Header.tsx`, which does not exist. The desktop header row actually lives in `src/components/Header.tsx` (it imports `MobileNav`/`isActiveDestination` from `layout/`). The smallest change was made there; `MobileNav.tsx` itself needed no change. The desktop row already used `isActiveDestination` for its active styling, so P1.T2 reduced to adding `aria-current` parity — the brief's "wire to the shared helper" was already true for styling.
- **Workflow prose:** `conductor/workflow.md` prose (Coverage gate section) already stated the 40/30 floor; only the Workflow Config block (29/21) was stale and was synced.
- **Tech-stack open question:** besides the coverage row and Coverage policy paragraph, the stale "ratchet at 3% lines / 3% functions" sentence in Open Questions & Assumptions #2 was updated to the same enforced floor (same file, same fact).
- Home route `src/routes/index.tsx` unchanged, as expected.

## Notes

- Lint reports 21 warnings, all pre-existing in files outside this phase's Touches; none were introduced by this phase.
- No dependencies added; no `plan.md`/`spec.md`/`metadata.json`/`tracks.md`/`review.md`/`pr.md` edits.

## Primary verification

- **Date:** 2026-12-10
- **Command:** `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` (exact phase command, run synchronously by primary)
- **Exit:** 0 — type-check clean; lint exit 0 with 21 pre-existing warnings in untouched files (none new); format:check clean; 60 test files / 280 tests passed (including the new desktop-row aria-current test).
- **Phase guard:** squash allowed (`can_squash: true`, no unreported/merge/empty commits). Flagged `conductor/**` edits (`conductor/index.md`, `conductor/tech-stack.md`, `conductor/workflow.md`) are the plan-listed P1.T3 Touches — accepted as planned. Outside-listed `src/components/Header.tsx` accepted: plan Touches named a nonexistent `src/components/layout/Header.tsx`; the desktop row lives in `src/components/Header.tsx`.
- **Branches:** `feat/20261027-agent-content-api`, `fix/20261027-public-mobile-navigation`, `t3/ansyar-dev-domain-migration` deleted local+remote where present; `backup/local-main-before-reconcile` intact (verified `git branch -a`).
- **Verdict:** Phase 1 verified; AC-2, AC-5, AC-6, AC-7 pass.

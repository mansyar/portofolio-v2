# Review: 20261212-add-cmdk-command-palette

## Round 1 — 2026-12-12

Reviewer: native `conductor-reviewer` subagent `ses_d969e877bffe8xpuAWkb5eddyt`
(diff `df801da..3678d62`). Checks re-run by reviewer: palette tests 53/53 pass,
`pnpm type-check` clean, `pnpm lint` 0 errors (21 pre-existing warnings).
Coverage/build not re-run by reviewer; Phase 3 evidence stands (558 tests,
59.45% lines / 46.86% functions, build ok).

**Verdict: BLOCK** — two High accessibility defects in modal focus handling.

Security/privacy assessed sound by reviewer: server-side filtering
(`convex/projects.ts` `isVisible`; `convex/blog.ts` published + not-future),
admin `skip`-gating, hidden triggers, shortcut early-return on admin paths.

Accepted deviations assessed acceptable: object-form `useQuery_experimental`
(semantics verified against installed convex@1.51.2 source), provider wrapping
layout div in `__root.tsx`, `<fieldset>` group wrapper, inert hook fallback
(latent Low F9), fireEvent-only tests (F6).

### Findings

| ID | Severity | Summary | Disposition |
|----|----------|---------|-------------|
| F1 | High | `trapTab` preventDefaults every Tab — natural Tab/Shift+Tab steps dead; close button reachable only via wrap | Fix round 1 (required) |
| F2 | High | Backdrop/non-focusable click strands focus on `<body>`; trap (element onKeyDown only) no longer applies | Fix round 1 (required) |
| F3 | Medium | Definitive "No results" shown while lazy data still loading | Fix round 1 |
| F4 | Medium | `aria-expanded=true` + dangling `aria-controls` when listbox absent; no-results has no live role | Fix round 1 |
| F5 | Medium | Load-failure alert claims both sources failed when only one did | Fix round 1 |
| F6 | Medium | No live-browser walk (honestly disclosed); jsdom gaps let F1/F2 through; missing unit tests (select guard, Escape on button, X-click restore, admin-after-open) | Cheap tests in fix round 1; live smoke attempted by primary via T3 preview tools post-fix |
| F7 | Low | Provider+dialog in one 410-line file vs ~200-line guideline | Follow-up issue (reviewer: not a pre-merge refactor) |
| F8 | Low | First `useQuery_experimental` use; upgrade churn risk | Follow-up issue |
| F9 | Low | Inert hook fallback silently dead outside provider | Follow-up issue |
| F10 | Low | `MobileNav.tsx` duplicates `NavDestination` type | Fix round 1 (one-line import) |
| F11 | Low | Input sr-label identical to dialog heading; scope hint only in placeholder | Fix round 1 |

## Round 2 — 2026-12-12

Fix rounds: `4fe2dfc` (F1–F5, F6 tests, F10, F11) and `5546d00` (F2 focus:
backdrop press `preventDefault()` so the unmount restore wins — defect found
by the primary's live-browser smoke, then live-verified fixed). Evidence:
`verification/review-fix-1.md`. Primary re-runs after fixes: palette tests
64/64, `pnpm type-check` clean, `pnpm lint` 0 errors / 21 pre-existing
warnings. Reviewer re-ran palette tests (64/64), type-check, lint — all green;
coverage/build not re-run by reviewer (primary re-ran full gates pre-PR).

**Verdict: PASS WITH FINDINGS** — all Round-1 High/Medium findings fixed,
test-covered, and live-verified; no regressions in the fix round.

| ID | Status | Notes |
|----|--------|-------|
| F1 | Fixed | `moveFocusForTab` explicit movement; natural steps restored; live Tab cycle verified |
| F2 | Fixed | Backdrop pointerdown/mousedown dismissal + `preventDefault` focus-restore fix; document Tab fallback; live-verified |
| F3 | Fixed | No-results suppressed while loading |
| F4 | Fixed | Conditional `aria-expanded`/`aria-controls`; `role="status"` on no-results |
| F5 | Fixed | Per-source failure copy |
| F6 | Fixed (blocking part) | Select/Escape-on-button/X-click/public→admin tests added (limitations documented); live smoke verified real Tab cycle, lazy load, navigation, focus restore. Residual 360px + light/dark screenshots judged acceptable follow-up, not a blocker |
| F10 | Fixed | `MobileNav.tsx` imports shared `NavDestination` |
| F11 | Fixed | Input label "Search pages, projects, posts" |
| F7 | Deferred | ~480-line provider+dialog file — follow-up issue (below) |
| F8 | Deferred | First `useQuery_experimental` use — follow-up issue (below) |
| F9 | Deferred | Silent inert hook fallback — follow-up issue (below) |

## Follow-up issues (from review)

- F7 — split `CommandPalette.tsx` (provider/dialog/query wiring): https://github.com/mansyar/portofolio-v2/issues/39
- F8 — wrap `useQuery_experimental` calls in one helper / convex-upgrade note: https://github.com/mansyar/portofolio-v2/issues/40
- F9 — dev-only warning when inert `useCommandPalette` fallback `open()` is invoked: https://github.com/mansyar/portofolio-v2/issues/41

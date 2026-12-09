# Review: Complete the ansyar.dev domain migration (fallbacks, env, stored URLs)

- **Track:** `20261210-complete-ansyar-dev-domain-migration`
- **Type:** `bug`
- **Branch:** `fix/20261210-complete-ansyar-dev-domain-migration`
- **Range:** `ff10ac985852d580510d4d472117c781b1f539a2..3a5cbff`
- **Date:** `2026-12-10`
- **Verdict:** `PASS`

## Summary

The domain sweep is complete and correct against the spec: zero `ansyar-world.top` references in runtime code, tests, live docs, and built `.output/` (independent reviewer greps), with the stored-URL audit and dry-run proposal recorded and no production mutation (FR-5). Round 1 found one Medium finding (F1): the newsletter `from:` domain and AdminHeader display email literals changed in this track were not pinned by any test. F1 was fixed in-track via the review-fix fast path (source-guard assertions added; full checks green — see `verification/phase-R1.md`), so the final verdict is PASS with no findings remaining.

## Verification

Checks reused from integrated verification (no non-`conductor/` code changed after `4cc7525`); reviewer re-ran greps independently.

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | pass | `verification/integrated.md` |
| lint | `pnpm lint` | pass (21 pre-existing warnings) | `verification/integrated.md` |
| format | `pnpm format:check` | pass | `verification/integrated.md` |
| test | `pnpm test` | pass (57 files / 255 tests) | `verification/integrated.md` |
| build | `pnpm build` | pass | `verification/integrated.md` |
| grep | `ansyar-world.top` over `src/`, `convex/`, `public/`, `.output/`, FR-4 docs | pass (0 hits) | reviewer-independent greps |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 / AC-1 | P1.T1.2 | `src/lib/__tests__/site.test.ts`, `convex/__tests__/contact.http.test.ts`, phase-1 evidence | covered |
| FR-2 / AC-2 | P1.T1.3 | `UmamiScript.test.tsx`, `login.a11y.test.tsx`; newsletter/AdminHeader literals unpinned (F1) | partial |
| FR-3 / AC-3 | P1.T2.1 | `pnpm test` green; reviewer grep 0 hits in tests | covered |
| FR-4 / AC-4 | P1.T2.2 | reviewer greps 0 hits; diff inspection | covered |
| FR-5 / AC-5 | P1.T3.1 | `verification/phase-1.md` inventory, baseline counts, stored-URL conclusion + dry-run proposal | covered |
| FR-6 / AC-6 | P1.T3.2 | `verification/phase-1.md` lapse decision + manual post-deploy re-check exception | covered |
| NFR-1 | P1.T1, P1.T2 | diff inspection (string-only; no deps/env/API changes) | covered |
| NFR-2 | P1.T2.2 | `conductor/archive/**`, `docs/PRD.md`, `docs/PROGRESS.md` absent from diff | covered |
| NFR-3 | P1.T3 | phase-1 evidence (public GETs only, no secrets/live Convex) | covered |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- **F1 — Newsletter and AdminHeader domain literals unpinned by tests**
  - **File:** `convex/newsletter.ts:239`, `src/components/layout/AdminHeader.tsx:32`
  - **What:** `from: "Ansyar <newsletter@ansyar.dev>"` and the `admin@ansyar.dev` display string have no asserting test (`newsletter.sendWelcomeEmail.test.ts` stubs an empty `RESEND_API_KEY` and returns before any send; `login.a11y.test.tsx:39` pins only the login placeholder).
  - **Why:** A regression of either string back to `ansyar-world.top` keeps `pnpm test` green; only the manual AC-1 grep catches it, weakening the FR-2 regression guard.
  - **Fix:** Add literal source-guard assertions (`newsletter@ansyar.dev` in `convex/newsletter.ts`, `admin@ansyar.dev` in `AdminHeader.tsx`, and no old domain) in the style of `src/lib/__tests__/site.test.ts:40-50`.
  - **Requirement:** FR-2/AC-2
  - **Test gap:** New assertions pinning both literals.
  - **Status:** fixed in round 1 (`verification/phase-R1.md`).

### Low

- <none>

## Overrides

- <none>

## Plan compliance

Phase 1 only; all tasks P1.T1–P1.T3 (10 checkboxes) marked `[x]` with `Result: verified`, `Checkpoint: 48ba635`, and `Evidence` pointing at `verification/phase-1.md`. Phase checkpoint touches only files in the Phase 1 `Touches` unions. No task dropped.

## Out of scope

- Stored old-domain URLs (12 storage URLs, 5 `liveDemoUrl`s incl. subdomains, blog-content embeds) remain live until the owner-approved rewrite follow-up executes. The old domain must not lapse before that follow-up lands. Post-deploy live re-check should confirm: generated surfaces at 0, only itemised stored URLs remaining.

## Debt

- <none deferred — F1 fixed in-track under strict mode>

## Doc sync

`updated` — product/tech-stack domain lines were updated in-phase (P1.T2.2); post-review sync confirmed no further doc changes needed.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS WITH FINDINGS | 0 | 0 | 1 | 0 | 0 |
| 1 (fix) | PASS | 0 | 0 | 0 | 0 | 1 (F1 via `verification/phase-R1.md`; only Medium mechanical, no delta re-review required) |

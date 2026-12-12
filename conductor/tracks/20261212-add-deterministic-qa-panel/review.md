# Review: Add deterministic Q&A panel to pixel companion

- **Track:** `20261212-add-deterministic-qa-panel`
- **Type:** `feature`
- **Branch:** `t3/add-deterministic-qa-panel`
- **Range:** `d6a699e132345c493d871ed1d420a41c64b6f278..f78f195`
- **Date:** `2026-12-12`
- **Verdict:** `PASS`

## Summary

All requirements are implemented and the full suite is green. Round 1 found
one High (about résumé chip linking to the non-existent public route
`/resume`, F1), one Medium (bare short phrases substring-matching inside
ordinary words, F2), and two Low findings (duplicated greeting helper F3,
slug-segment matching F4). Phase R1 fixed all four at the root cause with
tests; the round-2 delta re-review confirmed F1–F4 fixed with no new
findings. Verdict: `PASS`. Checks were reused from
`verification/integrated.md` (commit `f78f195`) for round 1 and re-run by
the primary after R1 (505 tests, build exit 0).

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| test | `pnpm test` | pass (68 files / 497 tests) | `verification/integrated.md` |
| coverage | _(gate 40 lines / 30 functions; not run separately)_ | — | `workflow.md` |
| lint | `pnpm lint` | pass (21 pre-existing warnings in untouched files) | `verification/integrated.md` |
| format check | `pnpm format:check` | pass | `verification/integrated.md` |
| typecheck | `pnpm type-check` | pass | `verification/integrated.md` |
| build | `pnpm build` | pass | `verification/integrated.md` |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P2.T1, P2.T2 | `PixelCompanion.test.tsx`, `CompanionChatPanel.test.tsx` | covered |
| FR-2 | P1.T1 | `companion-qa.test.ts` | partial (F2, F4) |
| FR-3 | P1.T2, P2.T2 | `companion-qa.test.ts`, `CompanionChatPanel.test.tsx` | partial (F1) |
| FR-4 | P1.T2, P2.T1 | `CompanionChatPanel.test.tsx` | covered |
| FR-5 | P1.T1, P2.T1 | locked-copy + fallback tests | covered (via F2 fix) |
| FR-6 | P1.T2 | empty-snapshot tests | covered |
| FR-7 | P2.T2 | unmodified lost/footer/palette tests | covered |
| FR-8 | P2.T3 | 74 qa + 13 panel + hero tests | covered |
| NFR-1 | P1.T1, P2.T2 | no deps/storage/LLM in diff | covered |
| NFR-2 | P2.T1, P2.T2 | lazy-query panel test | covered |
| NFR-3 | P1.T1, P1.T2 | pure-module unit tests | covered |
| NFR-4 | P2.T1 | reduced-motion CSS + tests | covered |
| AC-1..AC-8 | P1.T1–P2.T3 | `verification/integrated.md` | covered (AC-3/FR-3 via F1/F4 fixes) |

## Findings

### Critical

- <none>

### High

- **F1 — Résumé chip links to non-existent public route `/resume`** — **Fixed in R1** (`RESUME_HREF = "/about"`, `companion-qa.ts:314`; assertions updated)
  - **File:** `src/components/features/home/companion-qa.ts:301`
  - **What:** `RESUME_HREF = "/resume"`; `src/routes` has no public resume route (public resume content lives at `/about`); only `/admin/resume/` exists. Every about answer's only chip 404s, and tests lock in the wrong href (2× `companion-qa.test.ts`, `CompanionChatPanel.test.tsx:175`).
  - **Why:** Broken FR-3 link contract on every about answer; suite stays green over a dead link.
  - **Fix:** Point `RESUME_HREF` at the existing public route (`/about`, which renders the public resume content/download), update the three assertions, and assert the about chip href equals that public route path.
  - **Requirement:** FR-3
  - **Test gap:** No test asserts the chip href resolves to an existing public route.

### Medium

- **F2 — Bare short phrases substring-match inside other words** — **Fixed in R1** (padded word-boundary matching, `companion-qa.ts:178,181`; collision tests added)
  - **File:** `src/components/features/home/companion-qa.ts:177`
  - **What:** Raw `normalized.includes(phrase)` scoring: `"hi"` matches inside `which/his/this/thinking`, `"hey"` inside `they`, `"work"` inside `framework/network`. `matchQuestion("what is this?")` returns the greeting answer instead of the FR-5 fallback.
  - **Why:** Common unmatched phrasings bypass the locked fallback and can steal intent-bearing questions scoring < 2.
  - **Fix:** Match phrases on word boundaries (pad normalized text with spaces and test `` ` ${phrase} ` ``, keeping multi-word phrases intact); keep weights unchanged. Add collision tests (`what is this?`, `what is his favorite color?`, `which framework does he use?`) while `hi`, `hi there`, `hey` still match greeting.
  - **Requirement:** FR-2, FR-5
  - **Test gap:** No collision phrasings tested.

### Low

- **F3 — `arrivalGreeting` duplicated between hero and qa module** — **Fixed in R1** (single definition in `companion-qa.ts:322`, re-exported from `PixelCompanion.tsx`)
  - **File:** `src/components/features/home/companion-qa.ts:309` (mirror) and `src/components/features/home/PixelCompanion.tsx:99` (original)
  - **What:** Two copies of the hour-bucket greeting can drift; Phase 2 already exports the hero helper, so the mirror is redundant.
  - **Why:** Drift risk between seed greeting and greeting-intent answers; identical today, both boundary-tested.
  - **Fix:** Single-source the helper in `companion-qa.ts`; `PixelCompanion.tsx` imports it (re-export to keep existing imports working) and deletes its copy. No import cycle (qa module must not import the component).
  - **Requirement:** FR-1
  - **Test gap:** Nothing asserts the two copies agree (eliminated by single-sourcing).

- **F4 — Project drill-down ignores individual slug segments** — **Fixed in R1** (segments length >= 4 as candidates, `companion-qa.ts:203-205`; slug-only tests added)
  - **File:** `src/components/features/home/companion-qa.ts:194`
  - **What:** Only the full normalized title or full normalized slug phrase match; a single slug segment (`devlog` for `devlog-cms`) does not trigger project-detail, although FR-2 says title "(or slug segments)".
  - **Why:** Partial FR-2 deviation (recorded in `phase-1.md`); AC-3 still covered; full-phrase matching avoids false positives from generic segments, hence Low.
  - **Fix:** Add individual slug segments of length >= 4 as candidates in `findFeaturedProject` (longest-match selection unchanged, word-boundary matching per F2), with a slug-phrase-only test whose title differs from the slug.
  - **Requirement:** FR-2
  - **Test gap:** Existing slug test also contains the normalized title; does not isolate slug matching.

## Overrides

- <none>

## Plan compliance

Compliant. All tasks P1.T1–P2.T3 are `[x]` with both phases verified; the
non-Conductor diff (7 files) is exactly the union of Phase 1+2 Touches with
one recorded deviation (`PixelCompanion.css` listed in Phase 2 Touches but
unchanged — panel positioning lives in `CompanionChatPanel.css`). No
dependencies added; no files outside Touches.

## Out of scope

- <none>

## Debt

- <none; all findings fixed in Phase R1 and confirmed by delta re-review>

## Doc sync

`none` — post-review check confirms no companion inventory exists in
`conductor/product.md`, `tech-stack.md`, or `product-guidelines.md` (only
unrelated robots.txt/typing-effect mentions), so no project-doc updates were
required. No code changed by this sync, so prior verification stands.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | BLOCK | 0 | 1 | 1 | 2 | 0 (Phase R1 appended) |
| 2 | PASS | 0 | 0 | 0 | 0 | F1, F2, F3, F4 fixed in R1; delta re-review PASS, no new findings |

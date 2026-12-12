# Review — Add tests for untested pure logic

- **Track:** `20261212-add-pure-logic-tests`
- **Date:** 2026-12-12
- **Reviewer:** `conductor-reviewer` subagent (read-only), diff `159a4d0..93577db`
- **Verdict:** **PASS-WITH-OVERRIDES** — no Critical/High findings; overrides and follow-ups below are accepted and tracked.

## Adjudicated overrides

1. **AC-2 validator scope — accepted override, not a spec failure.** `spec.md` requires accept/reject coverage for every exported validator in `convex/lib/validation.ts`; that module exports only `ALLOWED_MIME_TYPES`, `MAX_FILE_SIZE(_MB)`, `isAllowedMimeType`, `formatFileSize` — no slug/email/URL validators exist. The suite pins all actual exports. The spec's validator list was a brief assumption, correctly overridden by the real surface (recorded in phase-1 and integrated evidence).
2. **FR-6 heading-ids fix (`c84f7a9`) — minimal, regression-tested.** Seen-id suffix dedup only; slug algorithm unchanged; first occurrence keeps the exact pre-fix id; no break for single headings. Only production-code change in the track.
3. **Phase 3 helper adoption outside touches — justified.** `plan.md` expressly permits adopters recorded as deviations. PixelCompanion had 15 genuine duplicated timer-setup pairs; contact/newsletter swaps are behavior-identical. `restoreRealTimers()` is leak-safe (`clearAllTimers()` guarded, then `useRealTimers()`).
4. **DOMPurify `data:text/html` `<img src>` retention — accepted unpinned.** Inert in img context; `data:` hrefs stripped and pinned; `data:image/*` img pinned as allowed. No test blesses the retention. Decision deferred to Dependabot #25 review → issue #45 (F2).
5. **`TableOfContents.tsx` slug replication without dedup — accepted as filed follow-up.** Pre-existing, outside touches, not regressed by the heading-ids fix. Filed as issue #44 (F1, Medium) before merge per workflow "no silent debt".
6. **Coverage ratchet 55/42 → 59/47 vs measured 61.79/49.73 — AC-7 compliant.** Strictly above old floor, ≤ actuals, ~2.7pt headroom, tighter than the previous ratchet's slack; actuals identical across two measured runs.

## Findings and dispositions

| ID | Sev | Finding | Disposition |
| --- | --- | --- | --- |
| F1 | Medium | `TableOfContents.tsx` replicates slug logic without dedup; duplicate headings share id/React key, links resolve to first heading | Filed: https://github.com/mansyar/portofolio-v2/issues/44 |
| F2 | Low | DOMPurify retains `data:text/html` URIs in `<img src>`; neither pinned nor fixed | Filed (grouped): https://github.com/mansyar/portofolio-v2/issues/45 — decide at Dependabot #25 |
| F3 | Low | Stale 55/42 gate + old actuals in `conductor/workflow.md` and `conductor/tech-stack.md` | **Fixed in review-fix round 1** (this commit): both docs updated to 59/47, measured 61.79/49.73 over 679 tests |
| F4 | Low | use-toast-mutation loading tests manually invoke sonner callbacks (brittle to sonner timing changes; deterministic today) | Filed (grouped): issue #45 — optional settle-driven mock hardening |
| F5 | Low | Absent `window.matchMedia` edge untested in use-media-query (hook would throw; negligible in modern browsers) | Filed (grouped): issue #45 — decide guard-vs-throw contract, then test |

## Requirements coverage (reviewer-verified)

FR-1 covered · FR-2 partial (override #1) · FR-3 covered · FR-4 covered · FR-5 covered · FR-6 covered · FR-7 covered · NFR-1/2/3 covered · AC-1 covered · AC-2 partial (override #1) · AC-3–AC-8 covered.

## Checks

- Reviewer targeted rerun: 14 files / 182 tests pass (all new + adopted suites).
- Primary integrated verification (`verification/integrated.md`): type-check/lint/format/test/coverage all exit 0; 679 tests; coverage 61.79 lines / 49.73 functions.
- Security: sanitize suite correctly covers script/iframe/form/object mXSS shapes and dangerous URI schemes; no unsafe output blessed. Pre-existing `image/svg+xml` in the validation allowlist pinned as-is (owner decision outside this track).

## Review-fix rounds

- Round 1: F3 doc-sync (workflow.md, tech-stack.md) + F1/F2/F4/F5 filed as issues #44/#45. No code changes required.

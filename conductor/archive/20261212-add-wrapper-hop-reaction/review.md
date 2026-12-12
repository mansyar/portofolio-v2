# Review: Add wrapper hop reaction to pixel companion

- **Track:** `20261212-add-wrapper-hop-reaction`
- **Type:** `feature`
- **Branch:** `t3/add-wrapper-hop-reaction`
- **Range:** `dca9185c0ffe2bd93b45c877fe6804302cc4605a..65cbb07`
- **Date:** `2026-12-12`
- **Verdict:** `PASS`

## Summary

The wrapper hop is correctly implemented and tested across FR-1..FR-6 and
NFR-1..NFR-3: the wrapper span inside the button re-anchors the bubble at
identical resting geometry, the `[data-state="speaking"]` selector plays a
320ms stepped double-bounce once per bubble show on the wrapper (sprite and
bubble move together), walk/bob/frame timelines are byte-unchanged, repeated
activations cycle lines without restarting the hop, and the reduced-motion
block disables the hop. Two Low traceability/comment defects (F1, F2) were
found in round 1 and fixed via the trivial-fix fast path; final verdict PASS.

## Verification

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| test | `pnpm test` | pass | `verification/integrated.md` (63 files, 316 tests); reviewer re-ran companion suite (6 passed) |
| coverage | (not configured) | n/a | — |
| lint | `pnpm lint` | pass | `verification/integrated.md` (pre-existing warnings only, none in touched files) |
| format | `pnpm format:check` | pass | `verification/integrated.md` |
| typecheck | `pnpm type-check` | pass | `verification/integrated.md` |
| build | `pnpm build` | pass | `verification/integrated.md` |

Freshness: integrated gate at `65cbb07` (= HEAD at review time); diff since
`c3b3773` touches conductor files only, so results were reused per freshness rules.

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1 | `PixelCompanion.test.tsx:30-45`, `PixelCompanion.tsx:66-70`, `PixelCompanion.css:42-47` | covered |
| FR-2 | P1.T2 | `PixelCompanion.css:227-247`, `verification/phase-1.md` | covered |
| FR-3 | P1.T2 | CSS diff pure insertions; walk/bob/timeline rules untouched | covered |
| FR-4 | P2.T2 | `PixelCompanion.test.tsx:61-90` (wrapper identity across activations), `PixelCompanion.tsx:48-62` | covered |
| FR-5 | P2.T1, P2.T2 | `PixelCompanion.css:305-307`, `PixelCompanion.test.tsx:122-150` | covered |
| FR-6 | P1.T1, P1.T2, P2.T1, P2.T2 | `verification/phase-1.md`, `phase-2.md`, `integrated.md` | covered |
| NFR-1 | P1.T1, P1.T2 | diff excludes `public/companion-sheet.png`; sprite rule unchanged | covered |
| NFR-2 | P1.T2 | transform-only keyframes `PixelCompanion.css:231-247`; wrapper = button content box | covered |
| NFR-3 | P1.T1, P1.T2 | diff excludes `package.json`/`pnpm-lock.yaml` | covered |
| AC-1 | P1.T1, P2.T2 | `PixelCompanion.test.tsx:30-45` | covered |
| AC-2 | P1.T2 | `PixelCompanion.css:227-247`, `verification/phase-1.md` | covered |
| AC-3 | P1.T2 | CSS diff: walk/bob/timeline rules byte-unchanged | covered |
| AC-4 | P2.T1, P2.T2 | `PixelCompanion.css:305-307`, `PixelCompanion.test.tsx:122-150` | covered (behavior); traceability label fixed by F1 |
| AC-5 | P2.T2 | `verification/integrated.md` | covered |

## Findings

### Critical

- <none>

### High

- <none>

### Medium

- <none>

### Low

- **F1 — Requirement traceability labels swapped in plan/spec**
  - **File:** `conductor/tracks/20261212-add-wrapper-hop-reaction/plan.md:48-49`, `spec.md:82`
  - **What:** P2.T1 (reduced-motion CSS) tagged `covers: FR-4`; P2.T2 tagged `FR-5, FR-6`; spec maps reduced-motion AC-4 to FR-4, leaving FR-4 with no AC. Spec defines FR-4 as no-restart cycling (`spec.md:63`) and FR-5 as reduced motion (`spec.md:64`).
  - **Why:** Mislabelled mapping misdirects future audits/reverts; phase-level `Covers` is complete, so behavior coverage is unaffected.
  - **Fix:** Retag P2.T1 → FR-5, P2.T2 → FR-4/FR-5/FR-6; correct AC-4 `Verifies` to FR-5; record FR-4's verifying test explicitly in spec.
  - **Requirement:** FR-4/FR-5
  - **Test gap:** none

- **F2 — Reduced-motion comment misstates cascade**
  - **File:** `src/components/features/home/PixelCompanion.css:303-304`
  - **What:** Comment claims the override "wins on specificity as well as order"; identical selectors mean equal specificity — it wins on later source order only.
  - **Why:** Inaccurate rationale could mislead a future editor into reordering rules believing specificity protects the override. Behavior is correct.
  - **Fix:** Reword to state equal specificity plus later order.
  - **Requirement:** FR-5
  - **Test gap:** none

## Overrides

- <none>

## Plan compliance

Every planned phase and task is accounted for: Phases 1–2 verified with
checkpoints `099447f`/`c3b3773` and evidence files; no task dropped; final diff
(3 files) stays within the union of phase `Touches` plus F1/F2 review fixes.

## Out of scope

- <none>

## Debt

- <none — F1/F2 fixed in round 1 via trivial-fix fast path>

## Doc sync

`none` — internal animation detail only; no product/tech-stack/guideline contract changed, no new deps or commands (decided at doc-sync gate, confirmed post-review).

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | PASS WITH FINDINGS → PASS | 0 | 0 | 0 | 2 | 2 (trivial-fix fast path, `verification/phase-R1.md`) |

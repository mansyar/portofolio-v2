# Review: Add looping role rotation to hero TypingEffect

- **Track:** `20261212-add-looping-role-rotation`
- **Type:** `feature`
- **Branch:** `feat/20261212-add-looping-role-rotation`
- **Range:** `221a8ce02c8da3d60f53a2130ad98cd41b9aeaeb..b114f42`
- **Date:** `2026-12-12`
- **Verdict:** `PASS`

## Summary

The loop engine, hero/terminal wiring, reduced-motion handling, and timer
cleanup match FR-1..FR-7/AC-1..AC-6 as implemented and tested, with
single-mode backward compatibility preserved, and plan compliance is clean.
However, the reviewer's F1 layout risk was confirmed by primary measurement
(headless Chrome/CDP against the production preview): the longest-phrase
ghost box is 752px at `lg` font sizes and overflows the hero column by
152-364px into the terminal column at every `lg` width, and clips 82px past
the section at 360px — reclassified Medium to High. F2 (loop restarts on
inline-array identity changes) is Medium; F3-F5 are Low. `review.strict` is
true, so all five findings go to fix phase R1; no deferrals.

## Round 2 (delta re-review)

Fix phase R1 (squash checkpoint `d4b386c`, evidence
`verification/phase-R1.md`) addressed all round-1 findings. The delta
re-review (fresh reviewer delegate, round 2) confirmed every finding
resolved at the root with no regressions and no new findings:

- **F1 resolved** — hero role span cascade `text-2xl md:text-5xl
  lg:text-[2.625rem] xl:text-[3.5rem]` (`src/routes/index.tsx:50`); primary
  CDP re-measurement: ghost fits the column at 1024/1280/1440px and does not
  clip at 360px.
- **F2 resolved** — loop effect keys on a content-derived phrases key and
  reads phrases via ref; equal-content rerender regression test passes;
  changed phrases still restart correctly.
- **F3 resolved** — wiring assertions are anchored regexes tying
  `aria-hidden` wrappers to exact phrases/speeds and the sr-only span to
  inside the `h1`.
- **F4 resolved** — `useSyncExternalStore` over `matchMedia` (server snapshot
  `false`, stable subscribe/snapshot); comment corrected.
- **F5 resolved** — terminal `TypingEffect` wrapped in `aria-hidden="true"`.

Verification re-run by the primary on the R1 tree (`phase-R1.md` Primary
verification): type-check, lint, format:check, test (332/332), build — all
pass. Verdict: **PASS**.

## Verification

Checks reused per freshness rules from `verification/integrated.md`
(commit `b114f42` = HEAD; non-conductor diff since then is empty), which in
turn reused the Phase 2 primary verification on the identical code tree
(checkpoint `b44a8bd`).

| Layer | Command | Result | Evidence |
| --- | --- | --- | --- |
| test | `pnpm test` | pass (331/331) | `verification/integrated.md` |
| lint | `pnpm lint` | pass (0 errors; 21 pre-existing warnings, none in touched files) | `verification/integrated.md` |
| format check | `pnpm format:check` | pass | `verification/integrated.md` |
| typecheck | `pnpm type-check` | pass | `verification/integrated.md` |
| build | `pnpm build` | pass (client + SSR + Nitro) | `verification/integrated.md` |
| layout (F1) | CDP measure script vs `pnpm preview` at 360/1024/1280/1440 | **fail** — see F1 | primary measurement, 2026-12-12 |

## Requirements

| ID | Implemented by | Verified by | Status |
| --- | --- | --- | --- |
| FR-1 | P1.T1 | `typing-effect.test.tsx` fake-timer loop tests | partial (F2) |
| FR-2 | P2.T1 | route wiring + behavioral cycling tests | covered |
| FR-3 | P2.T1 | route wiring + behavioral cycling tests | covered (F5 note) |
| FR-4 | P1.T2 | ghost `data-text` tests + CSS | partial (F1) |
| FR-5 | P1.T2 | reduced-motion tests (zero timers) | covered (F4 note) |
| FR-6 | P1.T1 | unmount/remount timer tests | covered |
| FR-7 | P1.T3, P2.T2 | 15-test fake-timer suite | partial (F2, F3) |
| AC-1 | P1.T1 | progression/pause/erase/wrap tests | covered |
| AC-2 | P1.T1 | single-mode compatibility tests | covered |
| AC-3 | P2.T1 | route-source + behavioral tests | covered (F3 note) |
| AC-4 | P1.T2 | reduced-motion static tests | covered |
| AC-5 | P1.T2 | ghost sizing tests | partial (F1) |
| AC-6 | P1+P2 | type-check/lint/format/test/build green | covered |

## Findings

### Critical

- <none>

### High

- **F1 — Hero role ghost overflows its column at every `lg` width and clips at 360px**
  - **File:** `src/routes/index.tsx:47`
  - **What:** Primary CDP measurement (headless Chrome, device-metrics override, production preview, `.output` built with a dummy `VITE_CONVEX_URL`): the hero `.typing-effect` ghost box measures 831px wide at 1024px viewport (column ends at 491px; overflow 364px; overlaps the terminal column by 332px), 752px at 1280px (overflow vs column 157px, terminal overlap 125px), 752px at 1440px (overflow 152px, overlap 120px), and 416px at 360px (section ends at 350px; clipped 82px by the `overflow-hidden` section). Font sizes: 72px at `lg`, 36px base.
  - **Why:** FR-4/NFR-2 require rotation without surrounding layout disruption. The reserved box spills over the terminal column at desktop sizes and is visibly clipped on mobile. The pre-existing 15-char single phrase already marginally overflowed the 1024px column; the 21-char longest phrase makes it severe at all widths. jsdom cannot measure layout, so the suite stays green.
  - **Fix:** Give the hero orange role span its own responsive font-size cascade (the `TypingEffect` inherits it, ghost scales with it) sized so the measured ghost fits the column at every width — starting point: `text-2xl md:text-5xl lg:text-[2.625rem] xl:text-[3.5rem]` on the span at `src/routes/index.tsx:50`, adjusted against re-measurement. Acceptance: re-run the CDP measurement at 360/1024/1280/1440 and show ghost right edge within the column and section bounds at all widths. Phrases (FR-2) and the name sizes stay unchanged.
  - **Requirement:** FR-4, AC-5
  - **Test gap:** No layout assertion exists (jsdom cannot measure); verification is the CDP measurement recorded in `verification/phase-R1.md`.

### Medium

- **F2 — Loop effect restarts when the parent passes a new array with identical contents**
  - **File:** `src/components/ui/typing-effect.tsx:144`
  - **What:** The loop effect depends on the `loopPhrases` array identity; both route call sites pass inline array literals (`src/routes/index.tsx:54,91`), so any parent re-render creates a new array, triggering cleanup and a full loop restart (empty text plus `startDelay`) mid-cycle. Tests mask this: behavioral tests render once, wiring tests use stable module-level arrays.
  - **Why:** FR-1 cycling can stall/reset whenever the app re-renders (route switches, state changes). Latent today because the hero rarely re-renders, but a real correctness defect in the component contract.
  - **Fix:** Stabilize by content: depend on a joined phrases key and read the latest phrases from a ref inside the effect (or equivalently memoize the normalized phrases inside `TypingEffect`). Add a rerender test: mid-cycle, rerender with a new array of identical contents, advance timers, assert the cycle continues from the current position instead of restarting.
  - **Requirement:** FR-1, FR-7
  - **Test gap:** No rerender-with-equal-content test.

### Low

- **F3 — Route wiring test uses file-global substring assertions**
  - **File:** `src/components/ui/__tests__/typing-effect.test.tsx:251`
  - **What:** `aria-hidden="true"`, `className="sr-only"`, `speed={100}`, `speed={50}`, and the sr-only text are asserted as substrings anywhere in `src/routes/index.tsx`; they pass even if the attributes move off the hero wrapper, outside the `h1`, or onto another element.
  - **Why:** AC-3 structural wiring could regress while the suite stays green.
  - **Fix:** Scope assertions with ordered/anchored regexes (aria-hidden span wrapping the hero `TypingEffect`; sr-only span inside the `h1`), or equivalent structural checks.
  - **Requirement:** FR-7, AC-3
  - **Test gap:** No assertion ties `aria-hidden`/`sr-only` to their required elements/parents.

- **F4 — Reduced-motion hook syncs after paint; comment inaccurate**
  - **File:** `src/components/ui/typing-effect.tsx:21`
  - **What:** `usePrefersReducedMotion` starts `false` and syncs in a passive `useEffect` after paint, so reduced-motion users get a first paint with empty loop text until the effect flips; the comment at lines 15-17 claiming effect updates flush before paint is inaccurate for `useEffect`.
  - **Why:** FR-5 static rendering is reached only after a brief blank (ghost prevents CLS and CSS hides the cursor, and the transient timer is cancelled on the flip), but the guaranteed post-effect state is not the first-paint state.
  - **Fix:** Use `useSyncExternalStore` backed by `matchMedia` (`getServerSnapshot` returns `false`) so the reduced value applies before paint on hydration, and correct the comment.
  - **Requirement:** FR-5
  - **Test gap:** RTL flushes effects synchronously; no first-paint observation exists (accepted — jsdom limitation).

- **F5 — Terminal loop lacks the hero's `aria-hidden` treatment**
  - **File:** `src/routes/index.tsx:91`
  - **What:** The terminal `TypingEffect` cycles visible text without wrapping in `aria-hidden="true"`; assistive technology browsing the desktop terminal encounters rapidly changing partial command fragments with no static equivalent.
  - **Why:** NFR-3 states loop text is decorative motion over static content; the hero implements this (aria-hidden + sr-only), the terminal does not (the static `CodeBlock` does not contain the commands).
  - **Fix:** Wrap the terminal `TypingEffect` in `<span aria-hidden="true">` like the hero span at lines 52-58.
  - **Requirement:** FR-3, NFR-3
  - **Test gap:** No assertion covers the terminal line's accessible exposure.

## Overrides

- <none>

## Plan compliance

Both phases match `plan.md` tasks, Touches lists, and checkpoints; every task
is `[x]` with Result/Checkpoint/Evidence; recorded Phase 1 deviations are
documented in `verification/phase-1.md`; no new dependencies (NFR-1). The
final diff stays within the union of phase Touches.

## Out of scope

- Local preview requires `VITE_CONVEX_URL` at build time (500 otherwise). This
  is pre-existing environment behavior, not introduced by this track; the F1
  measurement built `.output` with a dummy value. No code change in this track.

## Debt

- <none — strict mode: all findings fixed in R1>

## Doc sync

`none` — R1 changed hero role sizing and ARIA/internal mechanics only; the `product-guidelines.md` Typing effect line remains accurate, and no spec/product/tech-stack updates were needed. Pre-review doc sync (§6) was also `none`.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | BLOCK | 0 | 1 | 1 | 3 | 5 in R1 (`d4b386c`) |
| 2 | PASS | 0 | 0 | 0 | 0 | — |

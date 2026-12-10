# Review: 20261211-fix-vite8-production-deploy

- **Track:** 20261211-fix-vite8-production-deploy
- **Type:** bug fix (CI/CD + deployment docs)
- **Branch:** t3/fix-vite8-production-deploy
- **Range:** 805d319190b172c2edb5f3017a32b4aa07e3e535..HEAD (`6b58d9a` at review time)
- **Date:** 2026-12-10
- **Verdict:** PASS WITH FINDINGS
- **Round:** 1

## Summary

The track fixes the broken production deploy (convex 1.51.2 CLI ahead of the
pre-bump backend) with the path-(b) `pnpm dlx convex@1.31.2` deploy pin,
hardens `deploy.yml` (per-ref concurrency, explicit main-push guards,
job timeouts), and adds an hourly read-only smoke workflow with deduped
issue handling. No Critical or High findings. Six Medium/Low findings are
all mechanically fixable and go into Review Fixes Phase R1; the reviewer
independently verified the pin semantics (`pnpm dlx convex@1.31.2 --version`
prints 1.31.2 against the locally installed 1.51.2). Post-merge proof
obligations (green main deploy run, smoke dispatch/dedupe runs, owner
backend confirmation) are recorded as debt below — they cannot exist
pre-merge by GitHub sequencing, and no green run is claimed anywhere.

## Verification

Reused from `verification/integrated.md` (commit `6b58d9a`) per freshness
rule: zero code changed since integrated verification ran
(`git diff --name-only 6b58d9a..HEAD -- . ':!conductor'` empty).

| Layer | Command | Result | Evidence |
|---|---|---|---|
| Coverage | `pnpm test:coverage` | exit 0; 310 tests; lines 50.51% / functions 36.47% (gate 40/30) | `verification/integrated.md` |
| Typecheck | `pnpm type-check` | exit 0 | `verification/integrated.md` |
| Lint | `pnpm lint` | exit 0 (21 pre-existing warnings) | `verification/integrated.md` |
| Format | `pnpm format:check` | exit 0 | `verification/integrated.md` |
| Build | `pnpm build` | exit 0 | `verification/integrated.md` |

Reviewer `needs` discharge: the docs-diff command the reviewer could not run
timed out in its shell; the primary ran it — docs changes are confined to
`conductor/workflow.md` (24 lines), `conductor/tech-stack.md` (6),
`conductor/roadmap.md` (2), `conductor/tracks.md` (1), and phase commits
touch only their Touches files. The post-merge `needs` entry is recorded as
debt D1–D3 below.

## Requirements

| ID | Status | Note |
|---|---|---|
| FR-1 | partial | Diagnosis verbatim and complete; owner-confirmed backend version absent (probe `unknown` + RM-7 inference). See F3. |
| FR-2 | partial | Path-(b) decision recorded pre-edit with rationale/flip/owner steps and implemented; owner input substituted autonomously (recorded deviation). See F3. |
| FR-3 | covered | Guards, concurrency, timeouts in `deploy.yml`. Wording overstatement is F4 (docs). |
| FR-4 | partial | Pin restores the pairing proven green through run `48477521929`; green run pending-post-merge. See F2. |
| FR-5 | partial | Smoke workflow implemented; dispatch run pending-post-merge; canonical greps decoupled (F1). |
| FR-6 | partial | Dedupe logic present and syntax-verified; live failure/recovery cycle unexercised. See F5/F6, D3. |
| FR-7 | covered | Docs updated; F4 wording fix in R1. |
| AC-1 | partial | See F3. |
| AC-2 | covered | Pin-only change; `package.json` convex stays 1.51.2. |
| AC-3 | partial | Mechanism evidenced; green main run pending-post-merge (D1). |
| AC-4 | partial | Assertions pass locally against the live site; dispatch run pending-post-merge (D2). |
| AC-5 | partial | Dedupe logic implemented; live proof pending-post-merge (D2/D3). |
| AC-6 | covered | Full gate green; coverage above ratchet. |
| NFR-1 | covered | No `src/`/`convex/`/dependency changes in the diff. |

## Findings

### F1 — Medium — `.github/workflows/smoke.yml:25`

- **What:** Canonical assertions are decoupled: line 25 only checks a
  `rel="canonical"` exists somewhere; line 26 only checks some
  `href="https://ansyar.dev` exists somewhere. A canonical on a wrong host
  other than `ansyar-world.top` would still pass.
- **Why:** FR-5 requires asserting the canonical is on `ansyar.dev`; the
  smoke exists to catch exactly this regression class and can false-pass.
- **Fix:** Assert both attributes on the same tag, e.g.
  `grep -qE '<link[^>]*rel="canonical"[^>]*href="https://ansyar\.dev'`
  (the app always renders rel before href, `src/components/seo.tsx:78`).
- **Requirement:** FR-5/AC-4.
- **Test gap:** Only a live-site mirror ran; no negative wrong-canonical test.
- **Disposition:** fix in Phase R1 (incl. synthetic negative test). Round-1
  delta re-review: core decoupling fixed; residual host-boundary gap found
  as RF1 (Low, `ansyar.dev.evil.example` prefix false-pass) and fixed in
  the same round via the trivial-fix fast path — the grep now requires a
  `/` or closing quote after `ansyar.dev`, with synthetic evil-suffix and
  wrong-host negatives recorded in `verification/phase-R1.md`. F1 closed.

### F2 — Medium — `conductor/tracks/20261211-fix-vite8-production-deploy/plan.md:41`

- **What:** Phases 2/3 verified with P2.T2/P3.T2 ticked although AC-3/AC-4/
  AC-5 run halves do not exist yet; Phase 2 Result lacks the pending
  annotation Phase 3 has; `manual_exceptions` covers AC-3's run half but
  not the smoke dispatch halves.
- **Why:** The sequencing rationale is honest, but the verified/ticked state
  overstates completion and the post-merge proof obligation is not
  registered as a configured manual exception.
- **Fix:** Annotate Phase 2 Result/P2.T2/P3.T2 as pending-post-merge like
  Phase 3; add the post-merge watch obligation (merge-push deploy run link,
  first smoke dispatch/hourly run green, no duplicate issue) to
  `manual_exceptions` and/or an explicit post-merge checklist; link runs
  when they exist.
- **Requirement:** FR-4/FR-5/FR-6, AC-3/AC-4/AC-5.
- **Disposition:** fix wording/registration in Phase R1; run links are debt
  D1/D2 (post-merge).

### F3 — Medium — `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-1.md:28`

- **What:** AC-1/FR-1 marked Met including an owner-confirmed backend
  version, but the probe returned body `unknown` and no owner answer was
  available; backend state is inferred from RM-7 plus no green deploy since
  `db70c64`.
- **Why:** FR-1 requires the owner-confirmed version and FR-2 owner input;
  both were substituted by primary inference (transparently recorded, but
  `integrated.md` marking AC-1 simply Met overstates it).
- **Fix:** Downgrade AC-1/FR-1/FR-2 in `integrated.md` to
  Met/partial-with-recorded-deviation; obtain/record owner confirmation of
  backend version and path-(b) acceptance before or immediately after merge.
- **Requirement:** FR-1/FR-2, AC-1.
- **Disposition:** wording fix in Phase R1; owner confirmation is debt D4.

### F4 — Low — `conductor/workflow.md:410`

- **What:** Docs say a main run "is never cancelled", but with
  `cancel-in-progress: false` GitHub still supersedes a queued (not started)
  main run when a newer main push arrives. Only the in-progress run is
  protected (which is what FR-3 requires).
- **Fix:** Reword in `workflow.md` (and an erratum in `verification/phase-2.md`):
  an in-progress main run is never cancelled; a queued main run may be
  superseded by a newer main push.
- **Requirement:** FR-3/FR-7.
- **Disposition:** fix in Phase R1.

### F5 — Low — `.github/workflows/smoke.yml:22`

- **What:** No `curl` carries `--max-time`. A hung connection can consume
  the 10-minute job timeout; a cancelled job does not trigger the
  `if: failure()` dedupe step, so a real outage could go unreported.
- **Fix:** Add `--max-time 30` to every curl in the assertions step.
- **Requirement:** FR-6.
- **Disposition:** fix in Phase R1.

### F6 — Low — `.github/workflows/smoke.yml:9`

- **What:** No concurrency group serializes smoke runs; a manual dispatch
  overlapping the hourly cron could double-create the marker issue
  (search-before-create is not atomic across runs).
- **Fix:** Add workflow-level `concurrency: { group: smoke, cancel-in-progress: false }`.
- **Requirement:** FR-6/AC-5.
- **Disposition:** fix in Phase R1.

## Plan compliance

All phases carry Result/Checkpoint/Evidence and ticked tasks; the diff stays
within the Touches union plus conductor scaffolding and the recorded
deviations (autonomous path-(b) decision, `t3/` branch rename, `--repo`
pinning). Issues: pending-post-merge annotations and AC-1 wording — F2/F3,
fixed in Phase R1.

## Out of scope

- The owner RM-7 backend bump itself and the eventual pin removal (tracked
  as RM-10 follow-up; the pin comment and docs name the exact steps).
- Any application-code change (NFR-1 forbids it here).

## Debt

- **D1 (post-merge):** watch the merge-push main deploy run to green
  (test + build-and-push + Convex deploy + webhook) and link it in track
  evidence. F2.
- **D2 (post-merge):** first smoke `workflow_dispatch` (or first hourly)
  run green; link it in track evidence. F2.
- **D3 (post-merge):** failure/recovery dedupe cycle proof — one marker
  issue across repeated failures, comment+close on recovery. F2/F6.
- **D4 (owner):** confirm the running backend version (Coolify image
  tag/digest) and acceptance of the autonomous path-(b) decision; flip to
  path (a) and drop the pin if the backend is bumped first. F3.

## History

| Round | Verdict | Critical | High | Medium | Low | Fixed |
|---|---|---|---|---|---|---|
| 1 | PASS WITH FINDINGS | 0 | 0 | 3 | 3 | — (Phase R1 next) |
| 1 re-review | PASS WITH FINDINGS | 0 | 0 | 0 | 1 (RF1) | F1–F6 fixed in Phase R1 (`8ae78c4`, `5baf55d`, `9911037`); RF1 host-boundary residual fixed same round (trivial-fix fast path) |

Verdict after round 1 fixes: **PASS WITH FINDINGS** (no Critical/High;
remaining items are post-merge proof obligations D1–D3 and owner
confirmation D4, recorded as debt).

## Doc sync

updated — deployment docs were synced in Phase 3 (`eed6fe4`) and corrected
in Phase R1 (`5baf55d`); review.md and this sync note are the only
post-review doc changes.

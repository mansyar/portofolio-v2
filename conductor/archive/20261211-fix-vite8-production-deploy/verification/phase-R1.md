# Phase R1 Verification — Review Fixes F1–F6

- Track: `20261211-fix-vite8-production-deploy`
- Phase: R1 — Review Fixes (round 1)
- Date: 2026-12-11
- Branch: `t3/fix-vite8-production-deploy`
- Base: `6abc3f2`
- Result: **verified**

## Finding fixes

| Finding | Fix | Verification result |
| --- | --- | --- |
| F1 — canonical assertions decoupled (`.github/workflows/smoke.yml`) | Replaced the two decoupled greps with one same-tag assertion: `grep -qE '<link[^>]*rel="canonical"[^>]*href="https://ansyar\.dev' "$homepage"` (commit `8ae78c4`). | Live mirror PASS; synthetic negative test PASS (see F1 three checks). |
| F2 — pending-post-merge registration | `plan.md` Phase 2 Result now carries the AC-3 run-link pending-post-merge annotation in the same style as Phase 3 (it did not already; tasks were not unticked). `conductor/workflow.md` `manual_exceptions` extended with `post-merge smoke verification run`; Deployment section gained a **Post-merge proof** bullet (watch merge-push main deploy run to green and link it; first smoke dispatch/hourly run green; failure/recovery dedupe proof with one marker issue, comment+close on recovery) (commit `5baf55d`). | Wording/registration present; run links remain post-merge debt D1–D3, not claimed. |
| F3 — AC-1 wording honesty (`integrated.md`) | AC-1 status downgraded to **Met/partial with recorded deviation — owner confirmation pending**; the FR-1..FR-7 row now records FR-1/FR-2 as partial with the same deviation (commit `5baf55d`). `verification/phase-1.md` untouched. | Overstatement removed; owner confirmation remains debt D4. |
| F4 — pending-run cancellation wording | `conductor/workflow.md` Deployment bullet reworded: an **in-progress** main run (including an in-flight Convex deploy) is never cancelled, while a **queued** main run may be superseded by a newer main push. `verification/phase-2.md` Notes bullet gained a `Correction (review F4)` note with the same distinction; history otherwise not rewritten (commit `5baf55d`). | Wording corrected in both places. |
| F5 — curl timeouts (`.github/workflows/smoke.yml`) | Added `--max-time 30` to every curl in the assertions step (homepage, sitemap, feed, robots, storage); no other curl flag changes (commit `8ae78c4`). | Live mirror used `--max-time 30` on all fetches; all 200. |
| F6 — serialize smoke runs (`.github/workflows/smoke.yml`) | Added workflow-level `concurrency: { group: smoke, cancel-in-progress: false }` after `on:` (commit `8ae78c4`). | YAML parse exit 0 (below). |

## F1 three checks

1. **Render order (source):** `src/components/seo.tsx:78` renders `<link rel="canonical" href={url} />` — `rel` before `href`, so the same-tag grep order matches the app output. PASS.
2. **Live homepage:** the new grep matches the live homepage during the local mirror run (`canonical same-tag: PASS`); the matched tag is `<link rel="canonical" href="https://ansyar.dev/"`. PASS.
3. **Synthetic negative test:** on synthetic HTML with canonical `href="https://example.com/"` plus a separate `href="https://ansyar.dev/about"` string elsewhere, the new grep correctly fails (grep exit 1; mirror printed `synthetic negative: PASS (grep correctly failed)`). PASS.

## Live assertion mirror

Same URLs/logic as the workflow assertions step (including the new canonical grep and `--max-time 30` curls), run locally via Git Bash against `https://ansyar.dev`:

| URL | Status |
| --- | --- |
| `https://ansyar.dev/` | 200 (canonical same-tag PASS; `ansyar-world.top` absent PASS) |
| `https://ansyar.dev/sitemap.xml` | 200 |
| `https://ansyar.dev/feed.xml` | 200 |
| `https://ansyar.dev/robots.txt` | 200 (Sitemap line PASS) |
| `https://api.ansyar.dev/api/storage/b4936460-dcf4-45a6-bee4-eb675b9a063c` (extracted from homepage) | 200 |

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | ---: | --- |
| static (YAML) | `python -c "import yaml,sys; [yaml.safe_load(open(f)) for f in sys.argv[1:]]" .github/workflows/deploy.yml .github/workflows/smoke.yml` | 0 | Both workflows parse. |
| live mirror | Git-Bash mirror script (same assertions/logic as `smoke.yml` step, `--max-time 30`) | 0 | All statuses above 200; canonical same-tag PASS; synthetic negative PASS; robots line PASS; storage 200. |
| static/unit (attempt 1) | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test` | 0 | `tsc --noEmit` passed; `biome check .` passed with 21 pre-existing warnings + 1 schema-version info, no new findings; `vitest run`: **62 test files passed, 310 tests passed**. No retry needed. |

## Commits

- `8ae78c4` — `fix(ci): bind smoke canonical check to one tag and serialize runs` (F1, F5, F6 — `.github/workflows/smoke.yml`)
- `5baf55d` — `docs(conductor): record review fix annotations and post-merge obligations` (F2, F3, F4 — `conductor/workflow.md`, `plan.md`, `verification/integrated.md`, `verification/phase-2.md`)
- This evidence file plus the `plan.md` R1 tick/annotation are committed on top as `docs(conductor): record Phase R1 verification`.

No app code, `package.json`, `src/`, or `convex/` files were changed; `review.md`, `metadata.json`, `spec.md`, `tracks.md`, and `roadmap.md` were not touched.

## Delta re-review fix (RF1, round 1)

The round-1 delta re-review returned PASS WITH FINDINGS with one residual
Low (RF1): the same-tag canonical grep lacked a host boundary, so
`https://ansyar.dev.evil.example/` false-passed. Fixed by the primary via
the skill's trivial-fix fast path: the grep now requires a host delimiter
after `ansyar.dev` —
`grep -qE '<link[^>]*rel="canonical"[^>]*href="https://ansyar\.dev[/"]'`
(`.github/workflows/smoke.yml:29`).

Verification (primary, 2026-12-10): both workflows still parse (PyYAML exit
0); live homepage matches; synthetic `ansyar.dev.evil.example` canonical
does not match; synthetic wrong-host (`example.com`) canonical with a
separate `ansyar.dev` href does not match; bare `https://ansyar.dev`
canonical (closing quote) matches. Affected checks: `pnpm type-check`
exit 0, `pnpm lint` exit 0 (21 pre-existing warnings), `pnpm format:check`
exit 0. The test suite was not re-run for this YAML-only grep change; the
last full run remains attempt 1 above (exit 0, 310 tests) at `9911037`.

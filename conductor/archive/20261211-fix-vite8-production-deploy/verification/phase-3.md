# Phase 3 Verification — Smoke workflow and deployment docs

- Track: `20261211-fix-vite8-production-deploy` — Fix failed Vite 8 production deploy and add post-deploy smoke checks
- Phase: 3 — Smoke workflow and deployment docs
- Date: 2026-12-11
- Branch: `t3/fix-vite8-production-deploy`
- Base: `09a6c40841a70b84b46f5ab5ec1ed783b32ea854`
- Head at verification: `eed6fe4e82fc2c641929113dc299bcd6605e5441` (`docs(conductor): record deploy guards, CLI pin, and smoke schedule` on top of `c36aec060aebc7cf75e423e5dc66da1bdf38a04a` `ci(smoke): add hourly production smoke checks with deduped issue handling`; the evidence commit contains this file)
- Result: **verified** (AC-4/AC-5 dispatch-run halves pending-post-merge — see dispatch attempt below; not blocked for this sequencing reason, per the phase brief)

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | ---: | --- |
| static (YAML) | `python -c "import yaml; yaml.safe_load(open('.github/workflows/smoke.yml')); print('YAML OK')"` | 0 | PyYAML parsed `.github/workflows/smoke.yml` successfully (`YAML OK`). |
| static (grep) | grep for `cron:`, `workflow_dispatch:`, `timeout-minutes:`, `issues: write`, and the marker title in `.github/workflows/smoke.yml` | 0 | 7 matching lines — see grep evidence below. |
| live assertions (attempt 1) | PowerShell + `curl.exe` script mirroring the workflow's assertion logic against the live site | 1 | Harness-script error only: the script assigned to PowerShell's read-only `$HOME` variable (`Cannot overwrite variable HOME`), so the homepage download failed locally. No site assertion ran; renamed the variable and re-ran. |
| live assertions (attempt 2, retry) | PowerShell + `curl.exe` script mirroring the workflow's assertion logic against the live site | 0 | `ALL LOCAL ASSERTIONS PASSED` — per-URL results in the table below. All requests read-only GETs. |
| dispatch | `gh workflow run smoke.yml --ref t3/fix-vite8-production-deploy` | 1 | Verbatim result below: GitHub reports the workflow is not on the default branch yet. Expected pre-merge; recorded, not treated as a failure of the workflow file. |
| full gate | `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` | 0 | `tsc --noEmit` passed; `biome check .` passed for both lint and format:check (21 pre-existing warnings, 1 info — the `biome.json` schema-version notice; checked 206 files, no fixes applied, no new findings in the touched files); `vitest run`: **62 test files passed, 310 tests passed** (257.51s); `vite build` client + SSR + Nitro environments all built successfully. |

## Grep evidence (`.github/workflows/smoke.yml`)

```text
Line 5:     - cron: '0 * * * *'
Line 6:   workflow_dispatch:
Line 11:     timeout-minutes: 10
Line 13:       issues: write
Line 60:           marker='[smoke] Production smoke check failing'
Line 62:           existing="$(gh issue list --repo "${{ github.repository }}" --search '"[smoke] Production smoke check failing" in:title state:open' --json number,title --jq '.[0].number // empty')"
Line 76:           existing="$(gh issue list --repo "${{ github.repository }}" --search '"[smoke] Production smoke check failing" in:title state:open' --json number,title --jq '.[0].number // empty')"
```

- Triggers (lines 3–6): hourly `schedule` cron `'0 * * * *'` plus `workflow_dispatch`.
- Job (lines 9–13): single `smoke` job on `ubuntu-latest`, `timeout-minutes: 10`, `permissions: issues: write`.
- Assertions (lines 15–52): `set -euo pipefail` with explicit `fail` exits — homepage 200 + `rel="canonical"` + `href="https://ansyar.dev` + no `ansyar-world.top` (lines 22–29); `/sitemap.xml` 200 (31–33); `/feed.xml` 200 (35–37); `/robots.txt` 200 + `^Sitemap: https://ansyar.dev/sitemap.xml` (40–43); storage spot-check extracting the first `https://api.ansyar.dev/api/storage...` URL via `grep -oE 'https://api\.ansyar\.dev/api/storage[^" ]*' | head -n1`, failing clearly when none is found (45–50). GET-only.
- Failure dedupe (lines 54–67): `if: failure()` step with `GH_TOKEN: ${{ github.token }}` searches open issues by the exact marker title `[smoke] Production smoke check failing`; comments on the existing issue with the run URL, otherwise creates it with that title and the run URL in the body. Never creates a duplicate.
- Recovery (lines 69–80): `if: success()` step searches by the same marker; if present, comments that checks pass again (with run URL) and closes the issue.

## Local assertion run (live site, attempt 2, exit 0)

Same curls/greps as the workflow's assertion step, executed locally against production:

| URL / check | Result |
| --- | --- |
| `GET https://ansyar.dev/` | 200 |
| canonical `rel="canonical"` present | yes |
| canonical `href="https://ansyar.dev` present | yes |
| `ansyar-world.top` in homepage body | absent |
| `GET https://ansyar.dev/sitemap.xml` | 200 |
| `GET https://ansyar.dev/feed.xml` | 200 |
| `GET https://ansyar.dev/robots.txt` | 200 |
| robots.txt `Sitemap: https://ansyar.dev/sitemap.xml` line | present |
| storage URLs in homepage HTML | 7 |
| first storage URL `https://api.ansyar.dev/api/storage/b4936460-dcf4-45a6-bee4-eb675b9a063c` | 200 |

These match the primary-verified live facts recorded in the phase brief (2026-12-10), including the identical first storage URL.

## Dispatch attempt (verbatim)

Command: `gh workflow run smoke.yml --ref t3/fix-vite8-production-deploy`

```text
HTTP 404: workflow smoke.yml not found on the default branch (https://api.github.com/repos/mansyar/portofolio-v2/actions/workflows/smoke.yml)
EXIT:1
```

GitHub requires a `workflow_dispatch` workflow to exist on the default branch (and the branch ref was never pushed — pushes are out of scope for this phase), so no dispatch run could start pre-merge. Per the phase brief: the attempt is recorded, the dispatch-run halves of AC-4/AC-5 are **pending-post-merge** (the first hourly cron run on `main`, plus a manual dispatch after merge, will prove them), and the phase is not marked blocked for this. The failure path was deliberately not exercised against the real repo's issues (no intentionally broken assertions were run).

## Docs changed

- `conductor/workflow.md` — **Deployment** section: updated the `build-and-push` guard to the explicit `github.event_name == 'push' && github.ref == 'refs/heads/main'` and the `deploy` stage to `pnpm dlx convex@1.31.2 deploy`; added concise bullets for (a) trigger scoping (build/deploy push-to-`main` only, PR/dependabot test-only, per-ref concurrency that never cancels a `main` run, 30-minute timeouts), (b) the deploy CLI pin and its removal condition (after the owner bumps the backend per the RM-7 runbook), (c) the hourly smoke workflow with deduped-issue behavior, and (d) the backend-before-client sequencing rule (not previously stated in this section).
- `conductor/tech-stack.md` — **Package Manager and Build Tooling / Commands** table: the Convex deploy (prod) row now reads `pnpm dlx convex@1.31.2 deploy` with the pin-until-backend-bump note. **Constraints** (Convex client/backend version-pairing bullet): extended with the CI pin sentence (`pnpm dlx convex@1.31.2 deploy` until the bump lands, then removed); the backend-before-client rule was already stated there and is unchanged.

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| FR-5 | `smoke.yml`: hourly cron + `workflow_dispatch`; homepage 200 with ansyar.dev canonical and no `ansyar-world.top`; sitemap/feed 200; robots sitemap line on ansyar.dev; storage spot-check returns 200; job timeout; read-only checks | Grep evidence above (lines 3–13, 15–52); local live assertion run exit 0 with per-URL results above | **Met** (dispatch-run green pending-post-merge — see AC-4) |
| AC-4 | `smoke.yml` valid, hourly cron + dispatch present, manual dispatch run completes green with assertions evidenced | YAML validation exit 0; grep evidence; local assertion run exit 0; dispatch attempt verbatim 404 above (workflow not on default branch pre-merge) | **Pending-post-merge** (first hourly run on `main` proves the dispatch-run half) |
| FR-6 | Failing run opens a deduped issue (search-before-create by marker title; comment instead of duplicating); passing run after failures comments/resolves that issue | Dedupe + recovery steps at lines 54–80 (grep evidence); failure path deliberately not exercised against the real repo per the brief | **Met** (logic evidenced; live failure/recovery cycle pending-post-merge) |
| AC-5 | Dedupe logic present (search-before-create by marker title) and the verification run creates no duplicate issue | Search-before-create/comment/close logic at lines 54–80; no dispatch run occurred pre-merge, so no issue was created and none duplicated | **Pending-post-merge** (run half; logic evidenced) |
| FR-7 | Docs record trigger scoping, smoke schedule, and backend-before-client sequencing | Docs changed section above (`conductor/workflow.md` Deployment; `conductor/tech-stack.md` Commands table + Constraints) | **Met** |
| AC-6 | Deployment docs updated; touched code passes the full gate (type-check/lint/format/test, build at final phase) | Full-gate command exit 0 in commands table (310 tests passed; build green) | **Met** |

## Evidence paths

- This file: `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-3.md`
- Workflow: `.github/workflows/smoke.yml` (commit `c36aec060aebc7cf75e423e5dc66da1bdf38a04a`)
- Docs: `conductor/workflow.md` (## Deployment), `conductor/tech-stack.md` (Commands table; Constraints) (commit `eed6fe4e82fc2c641929113dc299bcd6605e5441`)
- Phase 2 hardening this phase documents: `conductor/tracks/20261211-fix-vite8-production-deploy/verification/phase-2.md`
- RM-7 backend bump runbook (pin removal condition): `conductor/archive/20261210-vite8-convex-upgrades-dependabot/verification/phase-3.md`

## Deviations

None. Only the three files in `Touches` plus this evidence file were changed. The `gh` issue commands carry an explicit `--repo "${{ github.repository }}"` (the brief's `--search`/`--json` form plus repo pinning, since the workflow performs no checkout and `gh` otherwise cannot resolve the repository) — behavior-equivalent to the brief's suggested invocations, recorded here for completeness. The canonical assertion checks `rel="canonical"` presence and an `https://ansyar.dev` href presence as two greps over the downloaded homepage (robust to attribute order and to `pipefail` SIGPIPE on minified one-line HTML), per the brief's wording.

## Notes

- The dispatch 404 is the expected pre-merge sequencing outcome (same class as Phase 2's AC-3): after merge, the first hourly cron run on `main` and/or a manual `workflow_dispatch` will exercise the live run, and the deduped-issue flow absorbs any transient deploy-window flap (spec Edge Cases).
- The local assertion attempt-1 failure was a harness-script bug (PowerShell read-only `$HOME` variable), not a site or workflow result; the identical logic on attempt 2 passed against the live site, matching the brief's primary-verified facts exactly (including the first storage URL `b4936460-…` among 7 homepage storage URLs).
- Lint/format output carries the same 21 pre-existing Biome warnings and 1 schema-version info as Phases 1–2; no new findings in the touched files, and the full gate (incl. build) exited 0.

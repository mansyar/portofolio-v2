# Phase 2 verification evidence and dashboard runbook

Track: `20261210-rewrite-stored-old-domain-urls` — Phase 2 (runbook +
final verification). Covers FR-5, FR-6, AC-5, AC-6.

Functions (from Phase 1, `convex/domainRewrite.ts`):

- `scanStoredDomainUrls` — `internalQuery`, no args. Read-only.
- `rewriteStoredDomainUrls` — `internalMutation`, args
  `{dryRun: boolean, confirm: string}`. `dryRun: true` ignores `confirm`
  and writes nothing. A non-dry-run apply requires
  `confirm === "rewrite"` exactly; anything else returns
  `{applied: false, reason: "confirmation_required"}` and writes nothing.

Rewrite rules, applied in one classifying pass (host portion only;
storage IDs, paths, query strings, and surrounding prose are preserved):

- R1: `https://api.ansyar-world.top/api/storage/<id>` →
  `https://api.ansyar.dev/api/storage/<id>`
- R2: any other `<subdomain>.ansyar-world.top` (with scheme) →
  `<subdomain>.ansyar.dev`
- R3: apex `ansyar-world.top` (with scheme) → `ansyar.dev`
- R4: any remaining bare `ansyar-world.top` mention (no scheme) →
  `ansyar.dev` equivalent

Kinds: R1–R3 are `url-scheme`; R4 is `bare-host`.

---

## Part A — Dashboard runbook (operator procedure, post-merge)

> **POST-MERGE MANUAL STEP (FR-6 exception).** Owner dashboard execution
> and the public re-crawl below are post-merge manual steps. They are
> NOT done in this repo/PR and no Convex function was called against any
> deployment from the implementation thread. After the owner runs this
> procedure, the functions stay deployed as permanent no-op utilities
> (internal-only; inert without deployment credentials). Removal is an
> optional later chore.

### A.1 Preconditions

1. **Deploy first.** This track's PR must be merged and the functions
   deployed to the production Convex deployment. If the dashboard does
   not list `domainRewrite:scanStoredDomainUrls` /
   `domainRewrite:rewriteStoredDomainUrls` (Functions tab, internal
   section), the deployment does not have them yet — deploy before
   proceeding.
2. **Confirm production.** Check the deployment name/URL shown in the
   dashboard header before every call. Never run the apply against a
   dev/staging deployment by accident — a wrong-deployment apply is a
   no-op for production content but pollutes the record. Stop if the
   header does not show the production deployment.
3. **Backup/export FIRST, before any apply.** Export the production
   deployment data from the Convex dashboard (or `convex export`)
   *before* step A.3c. Record here where the backup is stored and when
   it was taken:

   - Backup location: _<path / storage location>_
   - Backup taken at: _<timestamp>_
   - Exported by: _<operator>_

   The pre-run scan counts (A.3a) are the pre-state record; the export
   is the rollback source (A.7).

### A.2 Storage-ID spot-check (before applying anything)

1. Run the scan first (A.3a) and pick **one** storage URL from the scan
   samples (`samplesByRule.R1`, e.g.
   `https://api.ansyar-world.top/api/storage/<storageId>`).
2. Extract its storage ID and confirm the **same storage ID resolves on
   the new host** before applying anything:

   ```
   https://api.ansyar.dev/api/storage/<storageId>
   ```

   Expect an image response (200). R1 changes only the host, so the ID
   and path are unchanged — if the new-host URL does not resolve, STOP:
   do not apply; report the failing ID in the tower thread.
3. Record the spot-check here:

   - Storage ID checked: _<id>_
   - New-host URL result (status/content-type): _<result>_

### A.3 Exact call order

Run from the Convex dashboard Functions tab (internal functions) against
the **production** deployment, in this exact order. Dashboard names are
shown as `domainRewrite:<functionName>`.

#### A.3a Scan — `scanStoredDomainUrls` (no args)

Call `domainRewrite:scanStoredDomainUrls` with `{}`.

Record, per table and per field:

- `occurrences`, `byRule` (R1–R4 split), `byKind`
  (`url-scheme` vs `bare-host`), `docs` (doc ids plus slugs for
  projects/blogPosts, setting keys for siteSettings), and the sample
  URLs (`samplesByRule`, up to 3 per field and rule).
- Totals: `totalOccurrences`, `totalDocsExamined`, overall `byRule`,
  overall `byKind`.

This scan output is the **pre-run evidence**. Save the full result
(paste / file) with the tower-thread report for this run.

Fixture shape reference (Phase 1): `docsExamined = 9`,
`totalOccurrences = 13`, `byRule = {R1: 4, R2: 2, R3: 4, R4: 3}`,
`byKind = {url-scheme: 10, bare-host: 3}`. Production numbers will
differ — record the actual production values in A.4.

#### A.3b Dry run — `rewriteStoredDomainUrls` `{dryRun: true, confirm: ""}`

Call `domainRewrite:rewriteStoredDomainUrls` with:

```json
{"dryRun": true, "confirm": ""}
```

(`dryRun: true` ignores `confirm` entirely and writes nothing.)

Gate: the would-change counts (`totalDocsChanged`,
`totalFieldOccurrencesChanged`, and the per-table/per-field
`byRule`/`byKind`) **must match the scan from A.3a**. If they differ,
STOP and investigate — do not apply until scan and dry run agree.

#### A.3c Apply — `rewriteStoredDomainUrls` `{dryRun: false, confirm: "rewrite"}`

Call `domainRewrite:rewriteStoredDomainUrls` with:

```json
{"dryRun": false, "confirm": "rewrite"}
```

Record the applied result: `applied: true`, `totalDocsChanged`,
`totalFieldOccurrencesChanged`, and docs changed / occurrences changed
per table and per field (`docsChanged`, `fieldOccurrencesChanged` /
`occurrencesChanged`, `byRule`, `byKind`). These must match the dry-run
counts from A.3b.

Safety check (expected behavior, not a required step): an apply with
any other `confirm` value is a no-op returning
`{applied: false, reason: "confirmation_required"}` and writes nothing.
If you mistype `confirm`, that is what you will see — re-check the
argument and call again with exactly `"rewrite"`.

#### A.3d Re-scan — `scanStoredDomainUrls` (no args) MUST be zero

Call `domainRewrite:scanStoredDomainUrls` with `{}` again.

Gate: `totalOccurrences` MUST be `0`, with every per-table/per-field
count, `byRule`, and `byKind` at zero. Do not finish until the re-scan
is zero or every remainder is explained in the tower-thread report
(e.g. a field outside the scanned scope — see Part A.5; the scanner
covers projects, blogPosts, usesItems, resumeProfile, and siteSettings
only).

#### A.3e Idempotency note

Re-running the apply (`{dryRun: false, confirm: "rewrite"}`) after a
successful apply is a no-op: it reports 0 docs / 0 occurrences changed.
It is safe to re-run if a run is interrupted or its result is lost —
no double-rewrite is possible because the new host no longer matches.

### A.4 Per-field expected-counts table format

Fill one row per scanned field from the scan (A.3a), dry run (A.3b),
and apply (A.3c) results. Columns: table, field, R1, R2, R3, R4,
url-scheme, bare-host, docs (docs = per-field `docsChanged`; a document
changed in several fields appears in each of those rows — use the
per-table distinct count / overall total for the true document count).

**Worked example — Phase 1 fixtures (NOT a production expectation):**

Fixtures seeded 13 occurrences across 9 examined docs
(R1=4, R2=2, R3=4, R4=3; url-scheme=10, bare-host=3; 6 distinct docs
changed). Per-field rows from `convex/__tests__/domainRewrite.test.ts`:

| table | field | R1 | R2 | R3 | R4 | url-scheme | bare-host | docs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| projects | thumbnailUrl | 1 | 0 | 0 | 0 | 1 | 0 | 1 |
| projects | images | 1 | 0 | 0 | 0 | 1 | 0 | 1 |
| projects | liveDemoUrl | 0 | 1 | 0 | 0 | 1 | 0 | 1 |
| blogPosts | coverImageUrl | 1 | 0 | 0 | 0 | 1 | 0 | 1 |
| blogPosts | content | 1 | 0 | 1 | 1 | 2 | 1 | 1 |
| blogPosts | excerpt | 0 | 0 | 0 | 1 | 0 | 1 | 1 |
| usesItems | url | 0 | 1 | 0 | 0 | 1 | 0 | 1 |
| usesItems | imageUrl | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| resumeProfile | websiteUrl | 0 | 0 | 1 | 0 | 1 | 0 | 1 |
| siteSettings | key | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| siteSettings | value | 0 | 0 | 2 | 1 | 2 | 1 | 2 |
| **Total** | | **4** | **2** | **4** | **3** | **10** | **3** | **6 distinct docs** |

**Production run (fill in at execution time):**

| table | field | R1 | R2 | R3 | R4 | url-scheme | bare-host | docs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| projects | thumbnailUrl | | | | | | | |
| projects | images | | | | | | | |
| projects | liveDemoUrl | | | | | | | |
| blogPosts | coverImageUrl | | | | | | | |
| blogPosts | content | | | | | | | |
| blogPosts | excerpt | | | | | | | |
| usesItems | url | | | | | | | |
| usesItems | imageUrl | | | | | | | |
| resumeProfile | websiteUrl | | | | | | | |
| siteSettings | key / value (all string values, recursive) | | | | | | | |
| **Total** | | | | | | | | |

Re-scan (A.3d) target: every cell `0`.

### A.5 Post-run re-crawl-zero checklist

After the production deploy serving the rewritten content is live,
fetch each surface below and check **all** of:

- [ ] Page HTML contains **no** `ansyar-world.top` substring anywhere
      (`src`, `href`, inline content, JSON blobs, meta tags).
- [ ] Any stored images load from `api.ansyar.dev` (no broken
      thumbnails/covers).
- [ ] Demo / analytics / external links point at `*.ansyar.dev`
      hosts, not `*.ansyar-world.top`.

Surfaces (from the sitemap — `src/routes/sitemap[.]xml.ts` emits static
routes plus `/projects/<slug>` and `/blog/<slug>`; include every page
embedding stored images, demo links, or analytics):

- [ ] Home (`/`)
- [ ] Projects list (`/projects`)
- [ ] Each project detail (`/projects/<slug>` — one fetch per slug in
      the sitemap: _<list>_)
- [ ] Blog list (`/blog`)
- [ ] Each blog post (`/blog/<slug>` — one fetch per slug in the
      sitemap: _<list>_)
- [ ] Uses (`/uses`)
- [ ] Resume surface (any public page rendering
      `resumeProfile.websiteUrl`, e.g. the resume document on the
      about/resume page: _<URL>_)
- [ ] About (`/about`) and any other page rendering siteSettings values
- [ ] Any page embedding stored images/demo links/analytics embeds
      found in blog `content` (e.g. the self-hosting post's analytics
      script embed) — list checked URLs here: _<list>_

Criterion: zero `ansyar-world.top` mentions across all checked pages.
Any remainder: record the URL and the exact matched string in the
tower-thread report (per FR-6, report — the rewrite itself is
host-only text patching, so a remainder means a surface outside the
scanned fields, not a failed patch).

### A.6 HTTP resolution checks for each swapped host

R2 is **generic** (any subdomain → same subdomain on `ansyar.dev`); the
fixture tests prove it with placeholder subdomains (`demo.`, `tool.`),
and there is no hardcoded demo-host list in `convex/domainRewrite.ts`
or in `src/` (a `src/` grep finds only the apex `ansyar.dev`,
`api.ansyar.dev` fallbacks in sitemap/feed, and `www.ansyar.dev` in the
Umami `data-domains` — the demo/analytics hostnames live only in stored
content). The list below is the spec's assumed counterpart set
(FR-2 / spec assumptions). The A.3a scan samples are the production
source of truth: if they show a subdomain not listed here, add it to
this check and record it in the tower-thread report before applying.

For each host: `curl -I https://<host>/` (or a browser visit). Expect
success — 2xx/3xx, or a 4xx served by the app itself, is acceptable
(counterpart deployments are owner infra and may lag). DNS failure,
connection refused, or a TLS failure **to the old host** is a fail.

- [ ] `https://demo-lms.ansyar.dev/` — result: _<status/error>_
- [ ] `https://sequestration-calculator.ansyar.dev/` — result: _<status/error>_
- [ ] `https://portfolio-os.ansyar.dev/` — result: _<status/error>_
- [ ] `https://little-alif.ansyar.dev/` — result: _<status/error>_
- [ ] `https://analytics.ansyar.dev/script.js` — result: _<status/error>_
- [ ] `https://api.ansyar.dev/api/storage/<storageId>` (A.2 spot-check
      ID) — result: _<status/error>_

Explicitly confirm you are **NOT resolving the old
`*.ansyar-world.top` hosts anymore**: checked pages issue no requests
to `api.ansyar-world.top` / `*.ansyar-world.top` (page HTML and browser
network tab), and images load from `api.ansyar.dev`. Any swapped new
host that does not resolve is reported in the tower thread with its
error (FR-6) — it is not silently rolled back; counterpart deployment
is an owner infra step.

### A.7 Rollback note

Apply is a host-only text patch (storage IDs, paths, and prose
unchanged; only changed fields patched; no documents deleted). If the
post-apply scan (A.3d) or the re-crawl (A.5) shows corruption, restore
from the pre-run export taken in A.1 (re-import the backup). A
reverse-rewrite is unnecessary/manual — do not hand-edit individual
rows unless the backup import is impossible, and record any such
manual fix in the tower thread.

### A.8 Manual-exception statement (FR-6)

Owner dashboard execution (A.3) and re-crawl verification (A.5/A.6) are
POST-MERGE manual steps (`manual_exceptions`: production deploy
outcome). They are NOT performed in this repo/PR: functions deploy only
when this track merges, so the scan/dry-run/apply sequence is
necessarily post-merge. Any swapped host that does not resolve is
reported in the tower thread, not silently rolled back. The internal
functions remain deployed afterwards as permanent no-op utilities.

---

## Part B — Final verification evidence (P2.T2, FR-6 / AC-5)

Command run in foreground, synchronously, exactly as written:

```
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

| Step | Command | Result |
| --- | --- | --- |
| 1 | `pnpm type-check` | PASS — `tsc --noEmit`, clean, no errors |
| 2 | `pnpm lint` | PASS (exit 0) — `biome check .`, checked 199 files; only 21 pre-existing warnings in untouched files (`convex/blog.ts`, `convex/projects.ts`, `src/components/...`, `src/routes/...`), none in `convex/domainRewrite.ts` or its tests |
| 3 | `pnpm format:check` | PASS (exit 0) — same 21 pre-existing warnings, no format errors |
| 4 | `pnpm test` | PASS — 58 test files passed (58), 260 tests passed (260), duration 32.07s; includes the 4 `domainRewrite` fixture tests from Phase 1 |
| 5 | `pnpm build` | PASS — client built (36.77s), SSR built (4.01s), Nitro built (25.14s, generated `.output/nitro.json`); only pre-existing chunk-size / Rollup comment-annotation warnings |

Overall exit code: 0 (`&&` chain completed through `pnpm build`).

Manual-exception note (FR-6): owner dashboard execution (Part A.3)
and public re-crawl / HTTP host verification (Part A.5–A.6) are
post-merge manual steps (`manual_exceptions`: production deploy
outcome). They were NOT performed in this phase: no Convex function
was called against any deployment, no production credentials were
used or needed, and no `.env*` file was read. This phase touched only
this evidence file (`verification/phase-2.md`); no code changed, so
the run above verifies the final committed code state plus this
runbook. After merge + deploy, the owner runs Part A in the production
Convex dashboard; unresolved swapped hosts are reported in the tower
thread, not silently rolled back.

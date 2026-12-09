# Rewrite stored ansyar-world.top URLs to ansyar.dev — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Ship dashboard-runnable Convex functions that inventory every stored
`ansyar-world.top` URL in production content and rewrite them to the
ansyar.dev equivalents, so the owner can execute the migration manually from
the Convex dashboard after this track merges. Promoted from roadmap RM-9
(bug, medium), captured as a follow-up of the domain-migration track.

## Problem / Motivation

The code sweep (RM-1, merged) fixed every generated surface, but stored
content still carries absolute old-domain URLs: 12 distinct
`api.ansyar-world.top/api/storage/<id>` image URLs in project thumbnails and
blog covers, 5 stored `projects.liveDemoUrl` values, and blog-content embeds
(e.g. `analytics.ansyar-world.top/script.js` in the self-hosting post). The
old host's TLS is dead, so those images render broken today, and every stored
link breaks permanently when the old domain lapses. A code-only change
cannot rewrite database content.

## Goals & Success Metrics

- **Goal:** Every in-scope stored field contains only ansyar.dev URLs after
  the owner runs the rewrite from the Convex dashboard.
- **Metric:** Post-execution public re-crawl shows zero `ansyar-world.top`
  mentions on all sitemap pages; fixture tests prove scan/rewrite logic
  before anything touches production.

## Scope

### In Scope

- New module `convex/domainRewrite.ts`:
  - `scanStoredDomainUrls` — internalQuery, read-only inventory.
  - `rewriteStoredDomainUrls` — internalMutation, `dryRun` + `confirm` args.
- Fields scanned/rewritten: `projects{thumbnailUrl, images[], liveDemoUrl}`,
  `blogPosts{coverImageUrl, content, excerpt}`,
  `usesItems{url, imageUrl}`, `resumeProfile{websiteUrl}`, and all string
  values in `siteSettings`.
- Fixture tests (convex-test) seeding old-domain URLs across all fields.
- Dashboard runbook and dry-run report format in track verification evidence.

### Out of Scope

- Executing the rewrite from the implementation thread (owner-run in the
  prod Convex dashboard after merge, behind the dry-run gate).
- Removing the internal functions after use (internal-only; removal is an
  optional later chore).
- Deploying the four demo apps or Umami analytics to their `*.ansyar.dev`
  subdomains (owner infra; this track only rewrites the stored links).
- Committing post-merge execution results into the archived track (owner /
  tower re-crawl verification in the tower thread instead).
- Historical domain mentions in `docs/PRD.md` / `docs/PROGRESS.md` and
  `conductor/archive/**` (RM-5 / issue #14; archive immutable).

## Bug Details

- **Reproduction steps:**
  1. Load `https://ansyar.dev/` — project thumbnails render broken.
  2. Inspect an image `src`:
     `https://api.ansyar-world.top/api/storage/<storageId>`; requesting it
     fails TLS (curl exit 35), while the same ID on
     `https://api.ansyar.dev/api/storage/<storageId>` returns 200.
  3. Extended crawl of all 19 sitemap URLs found 261 old-domain mentions,
     the excess over generated mentions being stored values (12 distinct
     storage URLs, 5 `liveDemoUrl`s, blog-content embeds).
- **Expected behavior:** All stored URLs use `ansyar.dev` /
  `api.ansyar.dev` (same paths and storage IDs); public re-crawl contains
  zero `ansyar-world.top` mentions.
- **Actual behavior:** Stored absolute strings still name the dead old host.
- **Root-cause hypothesis:** URLs were saved as absolute strings at
  authoring/upload time under the old domain; the RM-1 sweep changed code
  fallbacks only, never database content.
- **Regression test:** Fixture tests seed old URLs in every in-scope field
  and assert: scan counts are exact, `dryRun` changes nothing, apply with
  the correct `confirm` rewrites everything, a second apply changes 0, and
  apply without the correct `confirm` writes nothing.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | `scanStoredDomainUrls` (internalQuery) inventories every in-scope document/field containing `ansyar-world.top`: per-table/per-field counts, document ids/slugs, and URL-scheme vs bare-host classification. Strictly read-only. | must |
| FR-2 | `rewriteStoredDomainUrls` (internalMutation) applies, in order: R1 storage host `api.ansyar-world.top/api/storage/` → `api.ansyar.dev/api/storage/` (same path/ID); R2 any `*.ansyar-world.top` → `*.ansyar.dev` (all four demo apps + analytics); R3 apex `ansyar-world.top` → `ansyar.dev`; R4 any remaining bare `ansyar-world.top` mentions. Returns per-field change counts. With `dryRun: true` it returns would-change counts and writes nothing. | must |
| FR-3 | Safety: apply requires the exact `confirm` argument value; the rewrite is idempotent (second run changes 0); it patches only string fields whose value changed and never deletes documents. | must |
| FR-4 | Fixture tests seed old-domain URLs across all in-scope fields (including HTML embeds, subdomains, and bare mentions) and prove scan counts, dry-run no-write, apply rewrite, confirm guard, idempotency, and re-scan zero. | must |
| FR-5 | Runbook recorded in `verification/phase-2.md`: backup/export first, spot-check one storage ID resolves on the new host, exact dashboard function names/args and order (scan → report counts → dryRun → apply), post-run re-crawl-zero checklist, and HTTP resolution checks for each swapped demo/analytics host. | must |
| FR-6 | Post-merge owner execution and re-crawl verification are recorded as a manual exception (workflow `manual_exceptions`: production deploy outcome); any swapped host that does not resolve is reported in the tower thread, not silently rolled back. | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Internal-only exposure: both functions are internal (not public API), callable only with deployment credentials (dashboard/CLI) |
| NFR-2 | In-track verification needs no production secrets or live deployment (convex-test fixtures); production runs are owner dashboard actions |
| NFR-3 | Surgical scope: one new Convex module plus its tests; no schema change, no dependency change |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Scanner returns exact per-field counts and classification for seeded fixtures | FR-1 |
| AC-2 | `dryRun: true` returns the same would-change counts as apply would, and the database is unchanged | FR-2 |
| AC-3 | Apply with correct `confirm` rewrites every seeded occurrence per R1–R4; subsequent scan returns 0 | FR-2 |
| AC-4 | Apply without the correct `confirm` writes nothing; a second apply reports 0 changes | FR-3 |
| AC-5 | `pnpm test` passes including the new fixture tests; final-phase `pnpm build` passes | FR-4 |
| AC-6 | `verification/phase-2.md` runbook lists function names/args/order, backup + spot-check preconditions, re-crawl-zero criteria, swapped-host resolution checks, and the manual post-merge exception | FR-5, FR-6 |

## Edge Cases

- `siteSettings` shape is confirmed against the schema in P1.T1; the
  scanner covers all string values in that table generically.
- Bare historical prose mentions of the old domain inside blog content are
  rewritten under R4 — the zero-mention re-crawl goal takes precedence.
- A swapped demo/analytics subdomain may not resolve until the owner
  deploys that app/host; the runbook re-crawl lists unresolved hosts.
- Storage IDs are unchanged by R1 (verified: same ID returns 200 on the new
  host), so image content itself is never at risk from the rewrite.

## Dependencies

- **Tracks:** `20261210-complete-ansyar-dev-domain-migration` — complete and
  merged (`d84c8ae` on `main`); its archived audit proposal is this track's
  source document.
- **External:** owner's production Convex dashboard access (post-merge
  execution only; no credentials needed in-track).

## Open Questions & Assumptions

- **Assumption (owner decision):** all four demo subdomains
  (`demo-lms`, `sequestration-calculator`, `portfolio-os`, `little-alif`)
  plus `analytics` are swapped to their `*.ansyar.dev` counterparts by the
  generic R2 rule, overriding the audit's confirm-first caution. Counterpart
  deployments are owner-side; unresolved hosts surface in re-crawl evidence.
- **Assumption:** the internal functions remain deployed after execution
  (internal-only, inert without deployment credentials); removal is an
  optional later chore.
- **Assumption:** a pre-apply backup/export is an owner step in the runbook;
  the scanner's output counts are the pre-state record.
- **Assumption:** the functions deploy only when this track's PR merges, so
  the owner's dashboard scan/confirm/apply sequence is necessarily
  post-merge (FR-6 manual exception).

## References

- Roadmap RM-9 (`conductor/roadmap.md`)
- `conductor/archive/20261210-complete-ansyar-dev-domain-migration/verification/phase-1.md`
  — baseline crawl and dry-run rewrite proposal (Rules A/B)
- `conductor/workflow.md` — Verification Strategy and `manual_exceptions`

# Complete the ansyar.dev domain migration (fallbacks, env, stored URLs) — Specification

> Requirements are stable. Once an `FR`, `NFR`, or `AC` ID is approved, do not
> renumber it. If a requirement is removed, mark it `Withdrawn` instead of
> deleting it.

## Overview

Sweep every hardcoded `ansyar-world.top` reference in runtime code, tests, and
live docs to `ansyar.dev` (Convex base `https://api.ansyar.dev`), audit the
emitted and stored surfaces read-only, and record the owner's decision to let
the old domain lapse. Promoted from roadmap item RM-1 (bug, high).

## Problem / Motivation

Infrastructure and env moved to ansyar.dev on 2026-12-09, but hardcoded
fallbacks still emit the old origin: the live homepage carries 21
`ansyar-world.top` mentions (canonical/OG/storage/mail surfaces), tests pin
the old origin, and docs contradict production. Anything still referencing
the old domain breaks when it lapses, and recruiters plus search engines see
the wrong brand today.

## Goals & Success Metrics

- **Goal:** No production surface, test fixture, or live doc depends on or
  references `ansyar-world.top`.
- **Metric:** Grep count of `ansyar-world.top` is zero in `src/`, `convex/`,
  `public/`, live docs, and built `.output/`; audit evidence committed under
  `verification/phase-1.md`; `pnpm test` green.

## Scope

### In Scope

- Runtime origin fallbacks: `src/lib/site.ts` default origin, Convex HTTP
  canonical origin and derived CORS behavior, sitemap/feed Convex URL
  fallbacks (`https://api.ansyar.dev`).
- Email defaults and strings: welcome-email site URL, newsletter `from:`
  domain, admin login placeholder / header email.
- Emitted surfaces: `public/robots.txt` sitemap URL, Umami `data-domains`
  (apex + www).
- Test fixtures under `src/**` and `convex/**` that pin the old origin.
- Live docs domain lines: `README.md`, `conductor/product.md`,
  `conductor/tech-stack.md`, `docs/content-api.md`, `.agent/workflows/*`
  examples.
- Read-only audit of public/stored absolute URLs with evidence recorded;
  dry-run rewrite proposal only if the audit finds stored old-domain URLs.

### Out of Scope

- `conductor/archive/**` — immutable historical evidence.
- Production env/secrets, DNS/registrar, Coolify/Cloudflare/Umami account
  configuration — already migrated by the owner; this track changes no infra.
- Executing any stored-data rewrite against production (audit + proposal
  only; execution needs explicit owner go-ahead as a follow-up).
- Historical domain mentions in `docs/PRD.md` / `docs/PROGRESS.md` and the
  stale coverage-policy docs — roadmap RM-5 / issue #14.
- Redirect infrastructure for the old domain — the owner chose lapse over a
  301 redirect.
- Dependency upgrades (workflow rule: no side-effect upgrades in a feature
  or bug task).

## Bug Details

- **Reproduction steps:**
  1. `curl https://ansyar.dev/` and count `ansyar-world.top` occurrences (21
     on 2026-12-10).
  2. `grep -r "ansyar-world.top" src convex public` — hits in
     `src/lib/site.ts:8`, `convex/lib/http.ts:17`,
     `convex/lib/welcomeEmail.ts:1`, `src/routes/sitemap[.]xml.ts:11`,
     `src/routes/feed[.]xml.ts:11`, `public/robots.txt:5`,
     `src/components/analytics/UmamiScript.tsx:25`,
     `convex/newsletter.ts:239`, plus test fixtures.
- **Expected behavior:** Zero old-domain references in shipped surfaces;
  canonical/OG/storage/mail URLs use `ansyar.dev` (Convex base
  `https://api.ansyar.dev`).
- **Actual behavior:** Env-layer values already point at ansyar.dev, but
  hardcoded fallbacks and stored/emitted surfaces still name
  `ansyar-world.top`.
- **Root-cause hypothesis:** The domain was changed at the infra/env layer
  only; code defaults, test fixtures, and docs were never swept.
- **Regression test:** Updated domain assertions in the site/HTTP/analytics/
  login tests fail against the old fallbacks and pass after the sweep;
  built-output grep (AC-5) is the end-to-end guard.

## Functional Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | Runtime origin fallbacks use `https://ansyar.dev`: `DEFAULT_SITE_ORIGIN`, Convex `CANONICAL_SITE_ORIGIN` (and derived CORS behavior), and sitemap/feed Convex URL fallback `https://api.ansyar.dev` | must |
| FR-2 | Email/analytics/admin strings use `ansyar.dev`: welcome-email default site URL, newsletter `from:` domain, Umami `data-domains` (`ansyar.dev,www.ansyar.dev`), admin email placeholder/display | must |
| FR-3 | No `ansyar-world.top` fixtures remain under `src/**` or `convex/**` tests, except an explicitly justified, recorded exception | must |
| FR-4 | Live docs name ansyar.dev / api.ansyar.dev: `README.md`, `conductor/product.md` domain line, `conductor/tech-stack.md` domain lines, `docs/content-api.md`, `.agent/workflows/*` examples | must |
| FR-5 | Read-only audit evidence in `verification/phase-1.md`: baseline live counts, built-output count, and stored/public absolute-URL conclusion, with a dry-run rewrite proposal if stored old-domain URLs exist (no production mutation) | must |
| FR-6 | The old-domain lapse decision is recorded in evidence, and the post-deploy live re-check is noted as a manual exception (workflow `manual_exceptions`: production deploy outcome) | must |

## Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | Surgical change only: origin string/config edits, no dependency upgrades, no API or behavior change beyond the origins and domains named |
| NFR-2 | `conductor/archive/**` remains untouched (immutable history) |
| NFR-3 | Verification needs no secrets and no live Convex (tests mock at the module boundary per workflow); the audit uses public URLs only |

## Acceptance Criteria

| ID | Criterion | Verifies |
| --- | --- | --- |
| AC-1 | Grep `ansyar-world.top` over `src/ convex/ public/` returns zero hits; fallbacks emit ansyar.dev | FR-1 |
| AC-2 | Email defaults, Umami `data-domains`, and admin strings use `ansyar.dev` (Umami: `ansyar.dev,www.ansyar.dev`) | FR-2 |
| AC-3 | `pnpm test` passes with zero old-domain fixtures in `src/**`/`convex/**` tests | FR-3 |
| AC-4 | Grep `ansyar-world.top` over the FR-4 live docs returns zero hits | FR-4 |
| AC-5 | Built `.output/` grep returns zero hits; `verification/phase-1.md` records baseline live counts, built-output count, and the stored-URL audit conclusion | FR-5 |
| AC-6 | Evidence records the lapse decision and lists the post-deploy live re-check as a manual exception | FR-6 |

## Edge Cases

- Production `SITE_URL` may carry the form `https://api.ansyar.dev/http`;
  code comments describing it must match the new host.
- `www.ansyar.dev` appears only where its old-domain counterpart existed
  (Umami `data-domains`); no new www canonical is introduced.
- Stored absolute old-domain URLs in DB content (e.g. inside feed/sitemap
  entries) are handled by audit + proposal, never silent mutation.
- Search-index caches may keep showing the old canonical until the lapse;
  the mitigation is that no live surface emits it after this track merges.

## Dependencies

- **Tracks:** none — RM-1 is the root; RM-3 (case studies) depends on this
  track.
- **External:** none for verification. Production env already points at
  ansyar.dev (owner updated GitHub secrets 2026-12-09); the audit reads
  public URLs only.

## Open Questions & Assumptions

- **Assumption:** The owner lets `ansyar-world.top` lapse (chosen over a 301
  redirect to ansyar.dev) and solely controls lapse timing at the registrar;
  this track only guarantees nothing in production depends on the old domain
  before that happens.
- **Assumption:** ansyar.dev mail DNS (MX/SPF/DKIM and the `newsletter@` /
  `contact@` mailboxes) is owner-managed outside this track; the track
  changes only the code-side string defaults.
- **Assumption:** Historical mentions in `docs/PRD.md`, `docs/PROGRESS.md`,
  and `conductor/archive/**` stay as-is for roadmap RM-5 / issue #14.
- **Question (resolved by audit):** Do stored absolute old-domain URLs exist
  in content? P1.T3 answers from evidence; any rewrite is a follow-up
  needing explicit owner go-ahead.

## References

- Roadmap RM-1 (`conductor/roadmap.md`)
- `conductor/workflow.md` — Verification Strategy and `manual_exceptions`
- Live audit 2026-12-10: homepage `https://ansyar.dev/` = 21 old-domain
  mentions; repo grep inventory in Bug Details

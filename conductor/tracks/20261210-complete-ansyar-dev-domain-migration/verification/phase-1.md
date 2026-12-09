# Phase 1 Verification — Domain sweep and audit

- **Track:** 20261210-complete-ansyar-dev-domain-migration — Complete the ansyar.dev domain migration (fallbacks, env, stored URLs)
- **Phase:** 1 — Domain sweep and audit
- **Date:** 2026-12-10
- **Branch:** `fix/20261210-complete-ansyar-dev-domain-migration`
- **Base:** `b9f185a1d5c7eee53e2700f8dc386b799cafe898`
- **Head (task commits):** `09d267c` (P1.T1 runtime sweep), `f076bac` (P1.T2 tests/docs sweep); this evidence file is committed on top as the P1.T3 commit
- **Result:** verified

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | `biome check .` — 21 pre-existing warnings (none in touched files; `noArrayIndexKey` / `useOptionalChain` / `noNonNullAssertion` debt recorded in `conductor/tech-stack.md`) |
| static | `pnpm format:check` | 0 | `biome check .` clean |
| unit | `pnpm test` | 0 | 57 test files passed, 255 tests passed |
| build | `pnpm build` | 0 | client + SSR + Nitro build succeeded; `.output/` generated (pre-existing chunk-size and Rollup comment warnings only) |
| audit | grep `ansyar-world.top` over `src/` | 0 hits | No matches after sweep |
| audit | grep `ansyar-world.top` over `convex/` | 0 hits | No matches after sweep |
| audit | grep `ansyar-world.top` over `public/` | 0 hits | No matches after sweep |
| audit | grep `ansyar-world.top` over `.output/` (built) | 0 hits | No matches in built output; `.output/public/robots.txt` carries `https://ansyar.dev/sitemap.xml`, bundle carries `data-domains="ansyar.dev,www.ansyar.dev"` and sitemap/feed fallback `https://api.ansyar.dev` |
| audit | grep `ansyar-world.top` over FR-4 live docs (`README.md`, `conductor/product.md`, `conductor/tech-stack.md`, `docs/content-api.md`, `.agent/workflows/`) | 0 hits | No matches after sweep |

The phase Verification command was run exactly as written, synchronously to completion:

```bash
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

(exit 0 overall; the chained `&&` means every layer above exited 0.)

## Acceptance criteria

| ID | Criterion | Evidence | Status |
| --- | --- | --- | --- |
| AC-1 | Grep `ansyar-world.top` over `src/ convex/ public/` returns zero hits; fallbacks emit ansyar.dev (FR-1) | Post-sweep greps: 0 hits in all three trees. `DEFAULT_SITE_ORIGIN` and Convex `CANONICAL_SITE_ORIGIN` are `https://ansyar.dev`; sitemap/feed Convex fallback is `https://api.ansyar.dev` (confirmed present in built `.output/`). CORS behavior derives from the new canonical origin (`convex/__tests__/contact.http.test.ts` "allows the production site origin even when SITE_URL is not an origin" passes with `https://api.ansyar.dev/http`). | met |
| AC-2 | Email defaults, Umami `data-domains`, and admin strings use `ansyar.dev` (Umami: `ansyar.dev,www.ansyar.dev`) (FR-2) | `convex/lib/welcomeEmail.ts` default `https://ansyar.dev`; `convex/newsletter.ts` `from: "Ansyar <newsletter@ansyar.dev>"`; `UmamiScript` `data-domains="ansyar.dev,www.ansyar.dev"` (asserted in `UmamiScript.test.tsx` and present in built bundle); login placeholder and `AdminHeader` display `admin@ansyar.dev` (asserted in `login.a11y.test.tsx`); `public/robots.txt` sitemap line is `https://ansyar.dev/sitemap.xml`. | met |
| AC-3 | `pnpm test` passes with zero old-domain fixtures in `src/**`/`convex/**` tests (FR-3) | `pnpm test`: 57 files / 255 tests passed. Post-sweep grep over `src/` and `convex/` (which includes all `__tests__`) returns 0 hits — no exceptions needed. | met |
| AC-4 | Grep `ansyar-world.top` over the FR-4 live docs returns zero hits (FR-4) | Post-sweep greps over `README.md`, `conductor/product.md`, `conductor/tech-stack.md`, `docs/content-api.md`, `.agent/workflows/`: 0 hits. `conductor/archive/**`, `docs/PRD.md`, `docs/PROGRESS.md` left untouched per spec. | met |
| AC-5 | Built `.output/` grep returns zero hits; `phase-1.md` records baseline live counts, built-output count, and the stored-URL audit conclusion (FR-5) | Built-output grep: 0 hits. Baseline live counts and stored-URL audit conclusion (with dry-run proposal, no production mutation) recorded below. | met |
| AC-6 | Evidence records the lapse decision and lists the post-deploy live re-check as a manual exception (FR-6) | Recorded below (§ Lapse decision, § Manual exception). | met |

## P1.T1.1 grep inventory (pre-edit classification)

Repo-wide grep for `ansyar-world.top` before editing returned 75 matching lines. Classified by scope:

### Runtime (`src/`, `convex/`, `public/` — non-test) — 10 lines

| File | Line | Hit |
| --- | --- | --- |
| `src/lib/site.ts` | 8 | `DEFAULT_SITE_ORIGIN = "https://ansyar-world.top"` |
| `convex/lib/http.ts` | 13 | comment: production `SITE_URL` is `https://api.ansyar-world.top/http` |
| `convex/lib/http.ts` | 17 | `CANONICAL_SITE_ORIGIN = "https://ansyar-world.top"` |
| `convex/lib/welcomeEmail.ts` | 1 | `DEFAULT_SITE_URL = "https://ansyar-world.top"` |
| `convex/newsletter.ts` | 239 | `from: "Ansyar <newsletter@ansyar-world.top>"` |
| `src/routes/sitemap[.]xml.ts` | 11 | Convex fallback `https://convex.ansyar-world.top` |
| `src/routes/feed[.]xml.ts` | 11 | Convex fallback `https://convex.ansyar-world.top` |
| `src/components/analytics/UmamiScript.tsx` | 25 | `data-domains="ansyar-world.top,www.ansyar-world.top"` (2 mentions, 1 line) |
| `public/robots.txt` | 5 | `Sitemap: https://ansyar-world.top/sitemap.xml` |
| `src/routes/admin/login.tsx` | 97 | placeholder `admin@ansyar-world.top` |
| `src/components/layout/AdminHeader.tsx` | 32 | display `admin@ansyar-world.top` |

Sitemap/feed fallback target confirmed against current production env naming (owner-updated 2026-12-09): the Convex base is `https://api.ansyar.dev`, so the fallback was changed to `https://api.ansyar.dev` (not `https://convex.ansyar.dev`). The site origin fallback is `https://ansyar.dev`.

### Tests (`src/**/__tests__/**`, `convex/__tests__/**`) — 8 lines + 1 regex guard

| File | Hits |
| --- | --- |
| `convex/__tests__/contact.http.test.ts` | comment (228), `SITE_URL` stub `https://api.ansyar-world.top/http` (231), request origin (237), expected allow-origin (243) |
| `convex/__tests__/contentAuth.test.ts` | request origins (123, 131) |
| `src/routes/__tests__/login.a11y.test.tsx` | placeholder assertion (39) |
| `src/components/analytics/__tests__/UmamiScript.test.tsx` | `data-domains` expectation (18) |
| `src/lib/__tests__/site.test.ts` | negative source guard `/ "https:\/\/ansyar-world\.top" /` (48) — escaped regex, surfaced by the broader grep; updated to guard the new origin (`ansyar.dev`) so the assertion keeps its meaning |

### Live docs (FR-4) — 18 lines

| File | Lines |
| --- | --- |
| `README.md` | 5 (domain link), 157 (`VITE_APP_URL`), 239–240 (content-API `BASE`) |
| `conductor/product.md` | 4 (domain line) |
| `conductor/tech-stack.md` | 115 (hosting), 199 (fallback origin), 228 + 230 (CORS canonical origin / HTTP base) |
| `docs/content-api.md` | 18 (base URL), 32 (`/http/...` note) |
| `.agent/workflows/setup.md` | 86–87 (Convex URLs → mapped to `https://api.ansyar.dev` per production naming), 97 (`media.` subdomain preserved), 108 (`contact@ansyar.dev`) |
| `.agent/workflows/page.md` | 104, 147, 181 (canonical / OG examples) |

### Out of scope — left untouched

- `conductor/archive/**` — immutable historical evidence (multiple files).
- `docs/PRD.md` (9 hits) and `docs/PROGRESS.md` (1 hit) — historical domain mentions stay per spec (roadmap RM-5 / issue #14).
- This track's own `spec.md` / `plan.md` mentions — Conductor state owned by the primary agent.

## Baseline live audit (pre-edit, read-only)

Measured 2026-12-10 with read-only `GET`s against the public site before any editing (occurrences of `ansyar-world.top` in the response body):

| Surface | URL | Mentions |
| --- | --- | --- |
| Homepage | `https://ansyar.dev/` | 21 |
| Sitemap | `https://ansyar.dev/sitemap.xml` | 19 |
| Feed | `https://ansyar.dev/feed.xml` | 12 |
| Robots | `https://ansyar.dev/robots.txt` | 1 |

The homepage count (21) matches the spec's 2026-12-10 baseline. Raw captures were saved during the audit under `.conductor/evidence/` (`baseline-homepage.html`, `baseline-sitemap.xml`, `baseline-feed.xml`, `baseline-robots.txt`; gitignored local artifacts).

## Stored / public absolute-URL audit conclusion

**Conclusion: stored old-domain absolute URLs exist in content. A code-only sweep cannot remove them; a dry-run rewrite proposal is included below. No production mutation was performed (read-only GETs only).**

Classification of the baseline mentions:

- **Sitemap (19/19 generated):** every hit is a `<loc>` built as generated origin + stored slug. No stored absolute URL. Fixed by the `siteUrl()` fallback change.
- **Feed (12/12 generated):** every hit is a channel/item `<link>`/`<guid>` built as generated origin + slug; excerpts contain no old-domain URLs. Fixed by the same change.
- **Robots (1/1 static):** the single sitemap line in `public/robots.txt`. Fixed.
- **Homepage (21 = 9 generated + 12 stored):**
  - 9 generated: canonical, `og:url`, `og:image`, `twitter:image`, JSON-LD `url` ×3, Umami `data-domains` ×2. Fixed by this sweep.
  - 7 stored storage URLs: `https://api.ansyar-world.top/api/storage/<storageId>` project thumbnails. In the schema these are stored strings (`projects.thumbnailUrl`, `projects.images[]` are `v.string`; public pages render them directly — `ctx.storage.getUrl` is only used for the admin media list in `convex/media.ts`).
  - 5 stored project links (`projects.liveDemoUrl`): `https://ansyar-world.top` (apex), `https://demo-lms.ansyar-world.top`, `https://sequestration-calculator.ansyar-world.top/`, `https://portfolio-os.ansyar-world.top`, `https://little-alif.ansyar-world.top/`.
- **Extended crawl (all 19 sitemap URLs fetched read-only, 261 mentions total):** every page carries the same 9 generated mentions; pages above 9 carry stored values — 12 distinct `api.ansyar-world.top/api/storage/<id>` URLs across project thumbnails and blog covers, the 5 `liveDemoUrl` values above, and blog-content-embedded absolute URLs (e.g. the self-hosting post page: 16 mentions, including `analytics.ansyar-world.top/script.js` and bare `api.ansyar-world.top` links inside stored HTML). The `/uses` page showed generated mentions only, but `usesItems.url`/`imageUrl` and `resumeProfile.websiteUrl` are free-text URL fields and must be included in any scan.

### Dry-run stored-URL rewrite proposal (proposal only — execution needs explicit owner go-ahead)

1. **Dry-run first (no writes):** owner-run read-only scan (Convex dashboard export or a temporary internal query) listing every document/field containing `ansyar-world.top`: `projects{thumbnailUrl, images[], liveDemoUrl}`, `blogPosts{coverImageUrl, content, excerpt}`, `usesItems{url, imageUrl}`, `resumeProfile{websiteUrl}`, `siteSettings` values. Record hit counts and slugs/IDs before anything is written.
2. **Rule A — safe host swap (same path, same storage ID):** `https://api.ansyar-world.top/api/storage/` → `https://api.ansyar.dev/api/storage/`, and apex content links `https://ansyar-world.top/<path>` → `https://ansyar.dev/<path>` where `<path>` is a site route. Precondition: verify one storage ID resolves on the new host (`curl -I https://api.ansyar.dev/api/storage/<id>`) before rewriting.
3. **Rule B — do not blind-swap subdomains:** `*.ansyar-world.top` live-demo URLs (`demo-lms`, `sequestration-calculator`, `portfolio-os`, `little-alif`) must not be rewritten by suffix replacement. The owner confirms each app is (or will be) deployed at its `*.ansyar.dev` counterpart, or the link is removed/replaced with a canonical URL, per project.
4. **Execute** as a separate owner-approved follow-up (admin CMS edits or an internal one-off mutation), then re-crawl the public pages and confirm zero old-domain mentions before the old domain lapses.

## Built-output grep

After `pnpm build`: grep `ansyar-world.top` over `.output/` returns **0 hits**. Positive checks in built output: `robots.txt` sitemap line uses `https://ansyar.dev`; the client bundle carries `data-domains="ansyar.dev,www.ansyar.dev"` and `DEFAULT_SITE_ORIGIN` `https://ansyar.dev`; the server bundle carries the sitemap/feed fallback `https://api.ansyar.dev`.

## Lapse decision

Per the spec's Open Questions (owner decision): **`ansyar-world.top` will be allowed to lapse at the registrar** — chosen over a 301 redirect to `ansyar.dev`. The owner solely controls lapse timing. This track guarantees nothing in shipped code/tests/live docs depends on the old domain before that happens; the stored-content URLs in the proposal above must be resolved (follow-up) before lapse or those particular content links/images will break. Search-index caches may keep showing the old canonical until the lapse.

## Manual exception — post-deploy live re-check

Workflow `manual_exceptions` includes "production deploy outcome". After this track merges and deploys, a human must manually re-check the live surfaces (agent verification cannot observe the production deploy):

- `curl https://ansyar.dev/`, `https://ansyar.dev/sitemap.xml`, `https://ansyar.dev/feed.xml`, `https://ansyar.dev/robots.txt` and count `ansyar-world.top` mentions.
- Expected after deploy: code-generated surfaces (sitemap, feed, robots, canonical/OG/JSON-LD, Umami `data-domains`) at **0**; any remaining mentions should be only the stored-content URLs itemized in the audit conclusion, pending the owner-approved rewrite follow-up.

## Evidence paths

- This file: `conductor/tracks/20261210-complete-ansyar-dev-domain-migration/verification/phase-1.md`
- Local audit artifacts (gitignored, not committed): `.conductor/evidence/baseline-homepage.html`, `.conductor/evidence/baseline-sitemap.xml`, `.conductor/evidence/baseline-feed.xml`, `.conductor/evidence/baseline-robots.txt`
- Task commits: `09d267c` (P1.T1), `f076bac` (P1.T2) on branch `fix/20261210-complete-ansyar-dev-domain-migration`

## Deviations

None. All changed files are within the phase `Touches` list (`src/**/__tests__/**` covers `src/lib/__tests__/site.test.ts`, whose negative regex guard was updated to the new origin as part of P1.T2.1's "any site tests the P1.T1.1 grep surfaces"). `conductor/archive/**`, `docs/PRD.md`, and `docs/PROGRESS.md` were not touched.

## Notes

- Mapping decisions follow the spec/brief exactly: site origin `https://ansyar.dev`; Convex base `https://api.ansyar.dev` (sitemap/feed fallback and `.agent/workflows/setup.md` Convex examples — `convex.ansyar-world.top` maps to `api.ansyar.dev`, not `convex.ansyar.dev`); `www.ansyar.dev` appears only in Umami `data-domains`, where its old-domain counterpart existed.
- `pnpm lint` reports 21 warnings, all pre-existing debt in untouched files; no new warnings were introduced.
- Baseline live audit used read-only public `GET`s only — no secrets, no live Convex writes, no production mutation.
- Stored-URL rewrite execution is explicitly out of scope for this phase (spec: audit + proposal only); it needs explicit owner go-ahead as a follow-up before the old domain lapses.

## Primary verification

Run independently by the primary agent on the reported head (`bd89bf0`) before acceptance:

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check` | 0 | `tsc --noEmit` clean |
| static | `pnpm lint` | 0 | 21 pre-existing warnings, none new (same count as subagent run) |
| static | `pnpm format:check` | 0 | clean |
| unit | `pnpm test` | 0 | 57 files / 255 tests passed |
| build | `pnpm build` | 0 | built in 20.26s |

Primary greps (own runs): `ansyar-world.top` → 0 hits in `src/`, `convex/`, `public/`, and built `.output/`. Working tree clean; changed files all within plan `Touches` (the guard script's `state_violations` flag for `conductor/product.md` / `conductor/tech-stack.md` is a parser artifact — both files are listed in Phase 1 `Touches` for P1.T2.2, and their diffs are domain-line-only, verified by inspection).

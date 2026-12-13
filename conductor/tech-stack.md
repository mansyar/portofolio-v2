# Technology Stack — Ansyar's Portfolio

Full-stack SSR web application. Single package (not a monorepo), TypeScript end to end,
self-hosted backend and deployment.

> **This document distinguishes current repository state from the agreed target state.**
> Where they differ, both are listed. Nothing in the repository has been changed by
> Conductor setup — the target state is reached through tracks.

## Languages and Runtimes

| Item | Current | Target |
| --- | --- | --- |
| Language | TypeScript 7.0.2 - native compiler (`tsgo`), strict, `noEmit` typecheck | TypeScript 7.0.2 |
| UI runtime | React 19.2 with React DOM | React 19.x (latest 19) |
| Server runtime | Node 24 - Dockerfile `node:24-alpine`, CI `node-version: 24`, `.nvmrc` | Node 24 everywhere |
| Package manager | pnpm 12.4.1 - pinned via `packageManager` in `package.json`, Dockerfile, and CI | pnpm 12.4.1 |
| Module system | ESM (`"type": "module"`) | ESM |

**Runtime is pinned consistently.** Node 24 and pnpm 12.4.1 are now the declared
versions across local development (`.nvmrc`), CI, and the Docker image, with pnpm
pinned through the `packageManager` field. The earlier drift between the local machine
and the container is closed.

## Frameworks and Major Libraries

| Layer | Choice |
| --- | --- |
| Full-stack framework | TanStack Start 1.145 (SSR via Vite plugin + Nitro server) |
| Routing | TanStack Router 1.144, file-based under `src/routes/`; `routeTree.gen.ts` is generated |
| Server state | TanStack Query 5.104 via `@convex-dev/react-query`, `useSuspenseQuery` + `convexQuery` |
| Backend | Convex 1.31.2 (self-hosted) - reactive DB, queries/mutations/actions, scheduler, file storage |
| Auth | Convex Auth 0.0.90 (`@convex-dev/auth`), JWT via `JWT_PRIVATE_KEY` + `JWKS` |
| Styling | **Tailwind CSS 4 is authoritative**; CSS custom properties in `variables.css` supply the design tokens Tailwind consumes, and co-located `*.css` files remain for what Tailwind cannot express (keyframes, terminal chrome) |
| Component primitives | Local, hand-built (`src/components/ui/`); `clsx` + `tailwind-merge`; `lucide-react` and `react-icons` icons |
| Rich text | Tiptap 3 (StarterKit, Link, Image, CodeBlockLowlight) for authoring; `react-markdown` + `remark-gfm` for rendering |
| Markdown → HTML (server) | `marked` 16 through a restricted renderer in `convex/lib/markdown.ts`, for content-API bodies only |
| PDF | `@react-pdf/renderer` 4.3 — resume generated from CMS data |
| Validation | Convex validators server-side, Zod 4 client-side |
| Sanitization | `isomorphic-dompurify` |
| Dates | `date-fns` 4 |
| Images | `sharp` 0.34 (server-side processing), local `optimized-image.tsx` |
| Toasts | `sonner` |

### Styling rule for new work

Tailwind is the first tool. Use utility classes in JSX for layout, spacing, typography,
and state variants. Reach for a co-located `.css` file only when:

1. The rule cannot be expressed as a utility (keyframes, `::before` terminal chrome,
   complex `[data-*]` selectors), or
2. A token must be defined or overridden (`variables.css`).

Never hardcode a color that already exists as a CSS custom property. The README's
"Vanilla CSS + CSS Variables" line describes the design-token layer, not a ban on
Tailwind.

## Package Manager and Build Tooling

- **pnpm**, lockfile committed (`pnpm-lock.yaml`). CI installs with
  `--frozen-lockfile`.
- **Vite 7** is the build engine; TanStack Start and Nitro are Vite plugins.
- **Path aliases** via `vite-tsconfig-paths` reading `tsconfig.json`.
- **Nitro is pinned to `3.0.1-alpha.1`** exactly - there is no stable 3.x line, so the
  prerelease the project was already running is pinned rather than floated.
- **Line endings are LF everywhere**, enforced by `.gitattributes`
  (`* text=auto eol=lf`). This is not cosmetic: the format gate compares exact bytes,
  so a platform-dependent working tree passes on Windows and fails on Linux CI.

### Commands

| Purpose | Command | Notes |
| --- | --- | --- |
| Dev server (port 3000) | `pnpm dev` | `vite dev --port 3000` |
| Production build | `pnpm build` | `vite build` |
| Preview built output | `pnpm preview` | — |
| Unit tests | `pnpm test` | `vitest run` |
| Coverage | `pnpm test:coverage` | `vitest run --coverage` (v8) |
| Browser smoke tests | `pnpm test:e2e` | `playwright test` (Chromium only; `webServer` builds + previews on `127.0.0.1:43173`) |
| Lint | `pnpm lint` | `biome check .` |
| Format | `pnpm format` | `biome check --write .` (check-only: `pnpm format:check`) |
| Typecheck | `pnpm type-check` | `tsc --noEmit` |
| Convex schema push (dev) | `npx convex dev --once` | No npm script wrapper today |
| Convex deploy (prod) | `pnpm dlx convex@1.31.2 deploy` | Run by CI only; pinned to the last proven backend pairing until the backend bump (see Constraints) |

## Data Stores and Schemas

Single Convex deployment, 16 tables declared in `convex/schema.ts`:
`skills`, `projects`, `blogCategories`, `blogTags`, `blogPosts`, `usesItems`,
`resumeProfile`, `workExperiences`, `education`, `certifications`,
`contactSubmissions`, `rateLimits`, `siteSettings`, `activityLogs`, `mediaFiles`,
`newsletterSubscribers`.

- Supporting Postgres storage is provisioned by self-hosted Convex on Coolify.
- Indexes are declared per table in the schema; queries use named indexes
  (e.g. `by_email`, `by_identifier_action`) instead of table scans.
- `rateLimits` implements contact-form rate limiting in the database, not in memory.
- Media binaries live in Convex File Storage, backed by Cloudflare R2.
- Generated artifacts under `convex/_generated/` are **committed** and lint-ignored.
  They must never be hand-edited; `convex dev`/`convex deploy` regenerate them.

## External Services and APIs

| Service | Use | Required for |
| --- | --- | --- |
| Self-hosted Convex | DB, functions, storage, auth | Everything |
| Cloudflare R2 | Object storage behind Convex File Storage | Media |
| Umami (self-hosted) | Analytics; `VITE_UMAMI_*` client-side, `UMAMI_*` for Convex actions | Dashboard widget |
| Resend | Newsletter welcome email | Notifications |
| Slack incoming webhook | Contact-form notifications | Notifications |
| Giscus (GitHub Discussions) | Blog comments | Comments |
| Coolify | Deployment target and webhook trigger | Deploys |

## Hosting and Deployment Target

`ansyar.dev` on a self-hosted VPS behind Coolify/Nginx.

- Multi-stage Docker build (`docker/Dockerfile`): `base` → `deps` → `builder` →
  `runner`, running as a non-root user, with a `/health` HTTP healthcheck and
  `CMD node .output/server/index.mjs`.
- Image published to Docker Hub as `<user>/portfolio-v2:latest` and `:sha`.
- `docker/docker-compose.yml` runs the app on port 3000 with `NODE_ENV=production`.
- CI (`.github/workflows/deploy.yml`) runs the **test** stage
  (typecheck → lint → format:check → test → build) on every pull request and every
  push to `main`. A separate **e2e** job (no dependency on the test/deploy jobs) runs the
  Playwright browser smoke suite on the same triggers in parallel and uploads
  trace/screenshot artifacts only on failure. Only a push to `main` continues to **build-and-push** (Dockerfile,
  GitHub Actions layer cache) and then **deploy** (`convex deploy` for the schema,
  then a Coolify webhook).

## Test, Coverage, Lint, Format, and Typecheck Tooling

| Concern | Current | Target |
| --- | --- | --- |
| Unit/component tests | Vitest 5, split environments via inline `test.projects` in `vite.config.ts` (`convex/**/*.test.ts` under node, `src/**/*.test.{ts,tsx}` under jsdom), Testing Library, `@testing-library/jest-dom/vitest` | keep Vitest |
| Test setup | `vitest.setup.tsx`; SSR plugins disabled under test to avoid hanging processes; `pool: 'forks'` with a short teardown timeout; `maxWorkers: 4` | keep |
| Coverage | `@vitest/coverage-v8` 5 + `test:coverage`, ratcheting gate at 59% lines / 47% functions enforced by `vite.config.ts`, which is the source of truth | keep, raise the floor as tests land |
| Browser smoke tests | `@playwright/test` 1.66, Chromium only; specs in `e2e/` (`public-pages`, `navigation`, `command-palette`) assert structural markers only (landmarks, headings, URLs), retries 0, no `waitForTimeout`; `webServer` runs the production build + Nitro preview on port 43173 with `VITE_CONVEX_URL` defaulting to the public deployment URL (env-overridable) | keep |
| Lint | **Biome 2.6** - `noExplicitAny` = **error**; the seven a11y rules (`noLabelWithoutControl`, `useButtonType`, `noStaticElementInteractions`, `useKeyWithClickEvents`, `noAutofocus`, `noSvgWithoutTitle`, `useHtmlLang`) promoted to **error** by track `20261026-accessibility-wcag-aa`; remaining debt (`noArrayIndexKey`, `useOptionalChain`, `noNonNullAssertion`) = warnings | **Biome** |
| Format | **Biome 2.6** - `biome check --write .`, LF enforced (`.gitattributes`) | **Biome** |
| Typecheck | `tsc --noEmit` - TypeScript 7.0.2 native compiler (`tsgo`) | **TypeScript 7** |

Test locations: `convex/__tests__/*.test.ts` for backend logic,
`src/**/__tests__/*.test.tsx` for components and utilities, and `e2e/*.spec.ts`
for Playwright browser smoke tests.

### Coverage policy

`@vitest/coverage-v8` with a `test:coverage` script, measured over `src/` and `convex/`,
excluding `convex/_generated/` and `src/routeTree.gen.ts`.

The gate is a **ratcheting floor** enforced by `vite.config.ts`, which is the source of
truth for the thresholds: **59% lines / 47% functions**. That floor sits below the
measured actuals of 61.79% lines / 49.73% functions recorded after track
`20261212-add-pure-logic-tests` (2026-12-12), over 679 tests (59.7% / 47.2% over
569 tests after the CmdK track; 57.65% / 43.84% before it).

Updated 2026-12-12 by track `20261212-speed-up-test-harness`: convex tests moved to
the node environment (inline `test.projects` in `vite.config.ts` — Vitest 5 removed
`environmentMatchGlobs`) and the floor ratcheted 40/30 → 55/42. Updated 2026-12-12
by track `20261212-add-pure-logic-tests`: floor ratcheted 55/42 → 59/47.

Raise the threshold as tracks add tests; never lower it to make a phase pass.

## Planned Modernization

The modernization work is complete. Every row below was closed by track
`20261024-tooling-modernization`; the verification notes record what was checked.

| Change | From | To | Verification required |
| --- | --- | --- | --- |
| Toolchain consolidation | ESLint 9 + Prettier 3.7 | Biome | **Done** - closed by track `20261024-tooling-modernization`. ESLint and Prettier removed; `noExplicitAny` remains an error, pre-existing a11y/style debt demoted to warnings rather than silenced. |
| Typecheck | `tsc` 5.7 | TypeScript 7 native compiler | **Done** - TypeScript 7.0.2 type-checks TanStack Start, Convex codegen, and `vite-tsconfig-paths` cleanly. The only change needed was removing the now-removed `baseUrl` from `tsconfig.json` (TS5102); no source file changed. |
| Runtime | Node 20 (Dockerfile + CI) | Node 24 | **Done** - closed by track `20261024-tooling-modernization`: `node:24-alpine`, CI `node-version: 24`, `.nvmrc`, and `packageManager` all in place. |
| Dependency freshness | mixed | current majors | **Done** - 40 packages moved within their existing majors; no major version changed. Two families are deliberately held: the TanStack Router family at its pre-update versions (`react-start` 1.145.3, `router` 1.144.0) because `react-start` 1.169 requires **Vite 8**, and `convex` at `1.31.2` because the CLI must match the self-hosted backend (see Constraints). Both are tracked separately. |
| Reproducibility | `"nitro": "latest"` | pinned semver | **Done** - pinned to exact `3.0.1-alpha.1`, the version `latest` was already resolving to. Confirmed building under Node 24. |
| Vite 8 + TanStack Start | Vite 7, `react-start` 1.145.3 | Vite `^8.4.2` (installed 8.4.2), `@tanstack/react-start` 1.170.1 (exact) | **Done (client/build side)** - track `20261210-vite8-convex-upgrades-dependabot` Phase 2 evidence. Full gate incl. Docker green. Nitro remains the `3.0.1-alpha.1` alpha pin: its pre-existing unmet `vite ^7` peer is known and does not block the build; revisit on Nitro stabilization. |
| Convex client | `convex` 1.31.2, `@convex-dev/auth` ^0.0.90, `convex-test` 0.0.41 | `convex` 1.51.2 (exact), `@convex-dev/auth` ^0.0.100, `@convex-dev/react-query` ^0.1.0 (already latest), `convex-test` 0.0.76 (exact), `@auth/core` ^0.41.3 | **Done (client side)** - track `20261210-vite8-convex-upgrades-dependabot` Phase 3: type-check/lint/format/tests/build/Docker + coverage gate (lines 50.51% / functions 36.47%) green with no `src/` or `convex/` code changes. The self-hosted backend image bump is **owner-operated** via the Phase 3 Coolify runbook and is not done by the track; auth 2.x is deliberately not adopted (breaks the current `convexAuth`/`Password`/`authTables` API surface - see Phase 3 evidence). |
| Dependency automation | reactive only | Dependabot proposals | **Done** - `.github/dependabot.yml` landed in Phase 1 of track `20261210-vite8-convex-upgrades-dependabot`: npm at `/`, weekly (Monday 06:00), minor+patch grouped, majors arrive individually, open-PR limit 5, no auto-merge. Proposals merge only behind the same green-baseline gate above. |

The sequence that was followed: **Node 24 → Biome → dependency refresh → TypeScript 7**,
each on a green baseline, with TypeScript 7 last because it touches every file's type
surface. Track `20261210-vite8-convex-upgrades-dependabot` then lifted the two held
families (Vite 8 / TanStack, then the Convex client) behind the full gate; the live
backend bump follows the Phase 3 runbook; Dependabot automation landed in that
track's Phase 1.

## Local Development Environment

1. `pnpm install`
2. `cp .env.example .env.local` and fill in values
3. `npx convex dev --once` to push the schema to the self-hosted backend
4. `pnpm dev` → `http://localhost:3000`

No containers are needed for local development; Docker is deployment-only.
`.env.local` holds secrets and is git-ignored. Public variables carry the `VITE_`
prefix and are inlined at build time — never put a secret behind that prefix.

Required variables: `VITE_APP_URL`, `VITE_CONVEX_URL`, `CONVEX_SELF_HOSTED_URL`,
`CONVEX_SELF_HOSTED_ADMIN_KEY`, `CONVEX_SITE_URL`, `JWT_PRIVATE_KEY`, `JWKS`,
`ADMIN_EMAIL`, `VITE_UMAMI_URL`, `VITE_UMAMI_WEBSITE_ID`. Optional:
`SLACK_WEBHOOK_URL`, `RESEND_API_KEY`, plus Convex-side `UMAMI_*`.
For agent authoring, `CONTENT_API_TOKEN` goes in `.env.local` and its SHA-256 digest in
`CONTENT_API_TOKEN_SHA256` on the deployment; both are optional, and without them the
content routes answer 401.

### Site head and origin (2026-10-26)

- **One title owner.** `src/components/seo.tsx` renders the only `<title>` on public pages,
  composing `<page title> | <site name>`. Route components pass bare page titles. The root
  route's `head` must not declare a title; `src/routes/__tests__/seo-surface.test.tsx` fails
  if it reappears. Admin pages (which do not render `Seo`) and the 404 boundary each own one
  title of their own.
- **One origin.** `siteUrl()` in `src/lib/site.ts` is the only source for canonical, Open
  Graph, sitemap, and feed URLs. It rejects loopback values and falls back to
  `https://ansyar.dev`, because a canonical must never name a developer machine.
- **Mail keeps `SITE_URL`.** Convex functions cannot import `src/`, so `convex/lib/welcomeEmail.ts`
  reads `SITE_URL` with the same default and treats an empty value as unset. A test pins the
  two defaults together.
- **Indexability.** `Seo` accepts `noindex`; capability URLs (`/newsletter/unsubscribe`) and
  the 404 boundary set it. `public/robots.txt` keeps only `Disallow: /admin/` — token pages
  are excluded with the meta tag, not `Disallow`, so crawlers can see the signal.

### Public writes and rate-limit identity (2026-10-27)

- **Two writes go over HTTP, not the hook path.** `POST /contact` and
  `POST /newsletter/subscribe` in `convex/http.ts` are the only client-reachable
  entry points for contact submissions and newsletter signup; the corresponding
  mutations are internal. This is the deliberate exception to "mutations go through
  `use-toast-mutation`": the limit has to be keyed on an identity the server derives
  from the connection, which a browser-facing mutation cannot do. Both forms call
  `postToConvex` in `src/lib/convex/http.ts`.
- **Identity rule.** `convex/lib/clientIdentity.ts` returns the rightmost public
  `x-forwarded-for` entry, falling back to `x-real-ip`. A proxy appends the address it
  saw, so anything the caller sent sits to the left of the truthful entry and is never
  reached. No usable header means `null`, never a placeholder.
- **Failure policy.** Contact refuses an unattributable request (429, no writes);
  newsletter proceeds on its address-keyed limit. Neither path writes a row against a
  shared placeholder, which is what made the previous `"unknown"` bucket a lockout
  vector for every unresolved caller.
- **Transport assumption.** One reverse proxy and no CDN. An edge that terminates the
  client connection would make every request arrive from its own address; that is a
  new design change, not a configuration tweak.
- **CORS.** `convex/lib/http.ts` always allows the canonical
  `https://ansyar.dev`, adds the origin of `SITE_URL` when that value parses as a
  URL, and adds loopback development. The allowlist is never derived from `SITE_URL`
  alone: production sets it to the HTTP base `https://api.ansyar.dev/http`, and a
  base URL is not an origin — deriving from it blocked both live forms until the
  canonical origin was allowed unconditionally. Responses carry `Vary: Origin` and
  preflight answers 204. A JSON `POST` preflights, so a missing handler fails in the
  browser while tests pass.

### Content API and agent writes (2026-10-27)

- **A third write path, server-to-server.** `/content/*` routes in `convex/http.ts` let an
  agent create, edit, publish, and unpublish blog posts without an admin session. They
  are the second deliberate exception to "mutations go through `use-toast-mutation`",
  and unlike the two browser forms they publish **no CORS headers**: a page is never a
  legitimate caller.
- **Credential.** `Authorization: Bearer <token>`. Only the SHA-256 digest is configured
  on the deployment as `CONTENT_API_TOKEN_SHA256`; the raw value stays in gitignored
  `.env.local` as `CONTENT_API_TOKEN`. A missing, empty, or malformed digest denies every
  request, and the comparison is constant-time. The token is never logged or echoed.
- **The admin rule is replaced by a reachability argument, not waived.** `create`,
  `update`, and `setPublished` live in `convex/contentApi.ts` as `internalMutation`s, so
  the Convex client API cannot call them; the only caller is the HTTP action that has
  already verified the token. `requireAdmin` is absent because there is no session, and
  a test asserts these functions are not public.
- **Markdown in, HTML out, safe by construction.** Bodies arrive as markdown and are
  rendered by a restricted `marked` renderer (`convex/lib/markdown.ts`): raw HTML is
  escaped, only allowlisted tags are emitted, and link/image destinations must be
  `http`, `https`, `mailto`, or relative. DOMPurify cannot be used here because Convex
  HTTP routes have no Node APIs and it needs `jsdom`; `sanitizeHtml` still runs at
  render as the final boundary.
- **Metering and attribution.** Writes are capped at 60 per hour per credential through
  the existing `rateLimits` table, keyed on the first 16 hex characters of the digest and
  never on the token itself. Every write appends an `activityLogs` row with
  `actorEmail: "agent@content-api"`, so automated edits stay distinguishable from the
  owner's.
- **Transport contract.** 256 KB body cap, `{ error }` JSON with 400 / 401 / 404 / 409 /
  413 / 429 / 500, and no delete route: deletion stays a human action in the admin UI.
  Drafts remain invisible to every public query, feed, and the sitemap.

### Content freshness signals (2026-12-10)

- **`updatedAt` maintenance.** `projects`, `blogPosts`, and `resumeProfile` carry an
  optional `updatedAt` set on create and bumped by content-edit mutations only
  (project create/update, post create/update/scheduled-publish — including the agent
  content-API create/update — resume profile update). Bulk visibility/feature
  toggles deliberately do not bump it. No backfill:
  pre-existing rows fall back to `publishedAt` (posts) or `_creationTime`.
- **One pure shared module.** `convex/lib/freshness.ts` has no Convex imports and is
  imported by both server queries and client components: thresholds (90d
  projects/resume, 180d posts), effective-timestamp fallback, clamped age-in-days,
  stale checks. Age is clamped at ≥ 0 and an item exactly at its threshold is fresh.
- **Admin-gated summary.** `dashboard.getFreshnessSummary` returns per-type
  stale/total plus a bounded oldest-first stale queue (visible projects and
  published posts only; an absent resume reports absent, never stale). The queue and
  the `FreshnessBadge` list badges are admin-only surfaces; no public UI exposes
  freshness.

## Constraints

- **Self-hosting is load-bearing.** Convex, R2, Umami, and Coolify are all
  owner-operated. There is no managed fallback for any of them.
- **Convex client and backend are version-paired.** The client is at `convex` 1.51.2
  (track `20261210-vite8-convex-upgrades-dependabot` Phase 3); the self-hosted backend
  bump is pending and owner-operated via that track's Phase 3 runbook (backup/export →
  bump the `convex-backend` image → `convex deploy` → smoke checks). Until the backend
  is bumped, do not `convex deploy` functions with the new CLI: a newer CLI against an
  older backend fails with `BadJsonBody: appDefinition: missing field 'functions'`
  (`docs/PROGRESS.md` records the same class of failure from an earlier misalignment).
  CI therefore pins its deploy step to `pnpm dlx convex@1.31.2 deploy` until the backend
  bump lands, after which the pin is removed. Any future upgrade requires upgrading the
  self-hosted backend first, then the CLI.
- **No `any`.** Enforced at error level by Biome (`noExplicitAny`); keep it an error,
  never a warning.
- **Committed generated code.** `convex/_generated/` and `src/routeTree.gen.ts` are
  tracked, so CI typechecks without a codegen step — but they must never be edited by
  hand.
- **Tight coupling to framework idioms.** Server state goes through `convexQuery` and
  `useSuspenseQuery`; mutations go through Convex React hooks wrapped by
  `use-toast-mutation`, except the two public writes above, which must reach Convex
  over HTTP so their limit can be keyed on the connection. Deviating elsewhere breaks
  the SSR + reactivity model.
- **Single package, no workspace.** `pnpm-workspace.yaml` carries `allowBuilds`
  (esbuild, sharp) and `minimumReleaseAgeExclude` entries for freshly released pins
  (`convex`, `@convex-dev/auth`); it declares no `packages:`. Do not add a `packages:` key
  or introduce a monorepo without a product-level decision.

## Rejected Alternatives and Why

| Alternative | Rejected because |
| --- | --- |
| Supabase (the previous stack) | Migrated away — see `docs/PRD.md` §14. Convex's reactive queries and colocated functions were preferred. |
| A hosted headless CMS (Contentful, Sanity, etc.) | Defeats the goal of demonstrating a self-built CMS and introduces a SaaS dependency. |
| Managed Convex Cloud | Self-hosting is itself part of the skill showcase. |
| Tailwind-only, tokens deleted | The terminal aesthetic depends on CSS custom properties for theming; tokens stay, Tailwind consumes them. |
| Full component-library adoption (Radix/shadcn wholesale) | Primitives are hand-built to keep the visual identity distinctive. |
| ESLint + Prettier long term | Two tools, two configs, duplicated ignores; Biome consolidates lint and format. |

## Upgrade and Maintenance Policy

- **Dependabot proposals, green-gate merges.** `.github/dependabot.yml` (landed in
  track `20261210-vite8-convex-upgrades-dependabot` Phase 1) opens weekly npm PRs —
  minor/patch grouped, majors individual, open-PR limit 5, no auto-merge. Proposals
  merge only behind the green-baseline gate below.
- **Modernization is complete but bounded.** Track `20261024-tooling-modernization`
  closed the staged work in the table above, and track
  `20261210-vite8-convex-upgrades-dependabot` lifted the two held families (Vite 8 /
  TanStack Start, then the Convex client). What remains bounded: the owner-operated
  backend bump follows the Phase 3 runbook, and Nitro stays on its alpha pin until
  stabilization (see the modernization table).
- **Convex schema changes** ship through `convex deploy` in the CI deploy stage; there is
  no manual production migration path.
- **Breaking upgrades require a green baseline first.** Verify with
  `pnpm type-check; pnpm lint; pnpm format:check; pnpm test; pnpm build` before and after.

## Open Questions & Assumptions

**Open questions**

1. **Coverage threshold trajectory.** The floor is now a ratchet at 59% lines / 47%
   functions, enforced by `vite.config.ts` (the source of truth). What is the intended destination, and should it apply to new code only
   (changed lines) rather than the whole project?
2. **`convex` script wrapper.** `convex dev` and `convex deploy` are invoked directly by
   README and CI. Should they get `package.json` scripts?

**Resolved**

- *Automated dependency updates.* Dependabot landed in track
  `20261210-vite8-convex-upgrades-dependabot` Phase 1: `.github/dependabot.yml`, npm
  at `/`, weekly, minor/patch grouped, majors individual, no auto-merge.
- *Vite 8 migration.* Landed in the same track's Phase 2: Vite `^8.4.2` with
  `@tanstack/react-start` 1.170.1 (exact snapshot). The router generator's rejection of
  `createFileRoute("/feed.xml" as any)` was resolved by dropping the casts; both XML
  routes serve 200 in SSR smoke.
- *Convex CLI/backend upgrade.* Client landed at `convex` 1.51.2 in Phase 3 of the
  same track; the backend bump is owner-operated via the Phase 3 runbook and remains
  pending (see Constraints). `@convex-dev/auth` 2.x was trialled and rejected (breaks
  the current API surface); 0.0.100 is the adopted line.
- *TypeScript 7 readiness.* TypeScript 7.0.2 type-checks the whole project - TanStack
  Start generated route types, Convex codegen, and `vite-tsconfig-paths` - with no source
  changes. The single incompatibility was `baseUrl`, which TypeScript 7 removed; `paths`
  resolves relative to the tsconfig directory without it, so deleting the line was
  behavior-preserving.
- *Pre-existing lint debt promotion.* Track `20261026-accessibility-wcag-aa` fixed all 77
  accessibility findings across Phases 1–3 (five single-instance rules in Phase 1,
  `noLabelWithoutControl` ×31 in Phase 2, `useButtonType` ×39 in Phase 3), then promoted
  the seven a11y rules (`noLabelWithoutControl`, `useButtonType`,
  `noStaticElementInteractions`, `useKeyWithClickEvents`, `noAutofocus`,
  `noSvgWithoutTitle`, `useHtmlLang`) from `warn` to `error` in `biome.json` in Phase 6,
  mutation-tested. What remains `warn` is the non-accessibility debt: `noArrayIndexKey`
  (16), `useOptionalChain` (3), `noNonNullAssertion` (3) — 22 warnings total, with no
  promotion planned in this track.

**Recorded assumptions**

- *Node 24 is the production runtime*, declared identically in the Dockerfile, CI,
  and `.nvmrc`.
- *Vitest is retained.* The modernization targets the lint/format/typecheck surface, not
  the test runner; Biome does not replace it. Vitest is now at 5.x with coverage enabled.
- *Committed generated files are intentional*, so CI does not need a codegen step before
  typecheck.
- *Tailwind-first styling applies to new work only.* Existing co-located CSS files are
  not to be rewritten for its own sake.

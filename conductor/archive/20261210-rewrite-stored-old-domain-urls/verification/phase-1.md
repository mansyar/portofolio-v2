# Phase 1 verification evidence

Track: `20261210-rewrite-stored-old-domain-urls` — Phase 1 (scan/rewrite functions + tests)

## Files changed

- `convex/domainRewrite.ts` — new. Pure host-rewrite helpers plus
  `scanStoredDomainUrls` (internalQuery, no args, read-only) and
  `rewriteStoredDomainUrls` (internalMutation, args `{dryRun, confirm}`).
  Covers projects (`thumbnailUrl`, `images[]`, `liveDemoUrl`), blogPosts
  (`coverImageUrl`, `content`, `excerpt`), usesItems (`url`, `imageUrl`),
  resumeProfile (`websiteUrl`), and recursively all string values in
  siteSettings (`key` + `value`). Rules R1–R4 classified in a single regex
  pass; counts split by rule and kind (`url-scheme` vs `bare-host`), doc ids
  (plus slugs / setting keys), and up to 3 samples per field+rule.
  Confirm gating: `dryRun` ignores `confirm` and writes nothing; non-dry-run
  requires `confirm === "rewrite"` or returns
  `{applied: false, reason: "confirmation_required"}` with no writes.
  Only the host portion is rewritten (storage ID / path verbatim); only
  changed fields are patched.
- `convex/__tests__/domainRewrite.test.ts` — new. Fixture tests seeding
  R1 storage URLs, R2 subdomain URL, R3 apex URL, R4 bare-host mentions in
  HTML content/excerpt, `images[]` elements, and a nested siteSettings value;
  asserts exact scan counts (13 occurrences, 9 docs examined; R1=4, R2=2,
  R3=4, R4=3), that dry-run and wrong-confirm write nothing, that apply
  rewrites every occurrence with storage IDs preserved and clean rows
  untouched, that a post-apply scan finds 0, and that a second apply changes 0.
- `convex/_generated/api.d.ts` — registration of the new `domainRewrite`
  module (see deviation below).

## Verification commands (run in foreground on final code state)

| Command | Result |
| --- | --- |
| `pnpm test` | PASS — 58 test files, 260 tests passed (includes the 4 new `domainRewrite` tests) |
| `pnpm lint` | PASS (exit 0) — `biome check .`; only 21 pre-existing warnings in untouched files (`convex/blog.ts`, `convex/projects.ts`, `src/components/...`, `src/routes/...`), none in the new files |
| `pnpm format:check` | PASS (exit 0) — same 21 pre-existing warnings, no format errors; new files were formatted with `pnpm exec biome check --write` scoped to them |
| `pnpm type-check` | PASS — clean, no errors |

Targeted run during development: `pnpm exec vitest run convex/__tests__/domainRewrite.test.ts` — 4/4 passed.

## Deviations

- `pnpm exec convex codegen` was attempted to register the new module but
  failed (exit 1: `No CONVEX_DEPLOYMENT set, run npx convex dev to configure
  a Convex project`). `convex/_generated/api.d.ts` was therefore hand-amended
  minimally in the same generated style (import + `domainRewrite` entry in
  `fullApi`, alphabetical after `dashboard`). Re-run codegen once a deployment
  is configured; the hand amendment should be a no-op diff then.

# Integrated verification — 20261210-rewrite-stored-old-domain-urls

Run by the primary agent after all phases verified, on branch
`t3/rewrite-old-domain-urls` at `b0340ec` (Phase 2 checkpoint), before review.

## Command

```
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

## Result: PASS (exit 0)

| Layer | Command | Result |
| --- | --- | --- |
| static | `pnpm type-check` | PASS — clean, no errors |
| static | `pnpm lint` | PASS (exit 0) — `biome check .`; 21 pre-existing warnings in untouched files (`convex/blog.ts`, `convex/projects.ts`, `src/components/...`, `src/routes/...`), none in new files |
| static | `pnpm format:check` | PASS (exit 0) — same 21 pre-existing warnings, no format errors |
| unit | `pnpm test` | PASS — 58 test files, 260 tests at first run (includes the 4 new `domainRewrite` tests); 261 after the review-fix round added a fifth `domainRewrite` test (see `review.md`) |
| build | `pnpm build` | PASS — client, SSR and Nitro builds completed; `.output/nitro.json` generated |

## Notes

- Phase evidence: `verification/phase-1.md` (functions + fixture tests),
  `verification/phase-2.md` (dashboard runbook + same full chain).
- Post-merge manual exception (FR-6): the owner dashboard execution
  (scan → dryRun → apply → re-scan-to-zero) and the public re-crawl-zero
  checklist are post-merge manual steps documented in `phase-2.md` Part A;
  they are not executed from this thread and the functions stay deployed
  as permanent no-op internal utilities.
- Known deviation carried from Phase 1: `convex/_generated/api.d.ts` was
  hand-amended to register `domainRewrite` because `convex codegen`
  requires `CONVEX_DEPLOYMENT`; re-run codegen once a deployment is
  configured (expected no-op diff).

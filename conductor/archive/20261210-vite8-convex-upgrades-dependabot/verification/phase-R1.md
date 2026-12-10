# Review Fix Phase R1 — Evidence

- Track: 20261210-vite8-convex-upgrades-dependabot
- Round: 1 (trivial-fix fast path, primary-executed)
- Date: 2026-12-10
- Base: `e20bc4c` (review record commit)
- Findings resolved: F-1, F-2 (both Low; no Critical/High/Medium in review)

## Fixes

- **F-1** (`src/components/ui/error-fallback.tsx`): restored the empty-message fallback
  (`error.message || "An unexpected error occurred."`) for `Error` instances, and
  replaced the unjustified `as { digest?: unknown }` cast with `"digest" in error`
  narrowing + `typeof === "string"` check.
- **F-2** (`conductor/tech-stack.md`): Constraints now state client at `convex` 1.51.2
  with the backend bump pending per the Phase 3 runbook (no `convex deploy` until then);
  `pnpm-workspace.yaml` bullet no longer says "solely"; Upgrade Policy records
  Dependabot as landed; Open Questions 1/4/5 (dependency automation, Vite 8, Convex
  CLI/backend) moved to Resolved with outcomes.

## Commands

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| typecheck | `pnpm type-check` | 0 | clean |
| lint | `pnpm lint` | 0 | 21 pre-existing warnings + biome schema info (unchanged baseline; no new diagnostics from this fix) |
| format | `pnpm format:check` | 0 | clean |
| test | `pnpm test` | 0 | 62 files, 310/310 passed |
| build | `pnpm build` | 0 | client + SSR + nitro built |

Exact chain: `pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build` → exit 0.

## Notes

- Only Medium/Low mechanical findings were fixed, so per the trivial-fix fast path no
  delta re-review delegate was required; checks above are the re-verification.
- Doc sync completed by F-2 (plus the earlier `15782cf` Dependabot-row correction):
  `metadata.doc_sync` set to `updated` in the fix commit.

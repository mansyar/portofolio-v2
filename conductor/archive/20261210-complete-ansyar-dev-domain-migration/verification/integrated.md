# Integrated Verification

- Date: 2026-12-10
- Branch: fix/20261210-complete-ansyar-dev-domain-migration
- Base: ff10ac985852d580510d4d472117c781b1f539a2 (origin/main at track start)
- Head: 4cc7525 (integrated template on top of state checkpoint 598fbc0 / phase checkpoint 48ba635)
- Result: verified

| Layer | Command | Exit | Summary |
| --- | --- | --- | --- |
| static | `pnpm type-check && pnpm lint && pnpm format:check` | 0 | type-check clean; lint/format exit 0 with 21 pre-existing warnings, none new |
| unit | `pnpm test` | 0 | 57 files / 255 tests passed |
| build | `pnpm build` | 0 | built in 31.84s; `ansyar-world.top` grep also 0 hits in built `.output/` (phase evidence) |

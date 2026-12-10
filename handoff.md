# note-copies — handoff

This file MUST contain only the facts the next session needs — what is uncommitted or running,
what waits on the owner, what is not proven, a measured fact a later step relies on — and it MUST
NOT contain history, the goal, the steps, their order or their design, which are `plan.md`'s.

## What waits on the owner

- The push of `main`, which cuts the first release (plan.md, "The first release").
- The repository is private: whether it goes public before the first publish, for npm's
  provenance.

## Not proven

- `.github/workflows/main.yml` has never run on GitHub: the push is its first run, mutation
  testing included.
- release-it-config's setup keeps CHANGELOG.md out of `.oxfmtrc.json` only; this project's
  formatter configuration is `oxfmt.config.ts`, where the changelog was added by hand. The setup
  did not report it, so another project set up by `oxc-config setup` has the same gap, for a
  release-it-config session to fix there.

## Measured facts a later step relies on

- Built `dist/cli.js`, run on a scratch copy of claude-code's seven copies with a
  `note-copies.config.ts` (`syncCommand: 'pnpm sync:vault-copies'`) against the real vault,
  checks them in sync (exit 0) on 2026-12-10: claude-code can switch to the package by writing
  that file and replacing its two scripts.
- `@stryker-mutator/core` 10.1.1 imports `typescript` at run time, hence `typescript@6.0.3` in
  devDependencies; its vitest runner 10.1.1 kills mutants under nested `describe` blocks with no
  patch, unlike the 10.0.0 claude-code patches.

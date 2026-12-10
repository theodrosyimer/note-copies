# note-copies — handoff

This file MUST contain only the facts the next session needs — what is uncommitted or running,
what waits on the owner, what is not proven, a measured fact a later step relies on — and it MUST
NOT contain history, the goal, the steps, their order or their design, which are `plan.md`'s.

## What waits on the owner

- Steps 4 and 5 wait on `release-it-config`'s setup script (its plan's steps 3 and 4), and on
  where the package is published (open in `~/dev/projects/personal/renovate-setup/plan.md`).
- Decisions made without a ruling, recorded in
  `src/slices/convert-note-to-repository-page/convert-note-to-repository-page.decisions.json`:
  an alias is the text of a link to a note not copied; a heading link keeps `name#Heading` as its
  text; the converter signature is `(note, { copy, copies })`, not the plan's `(note, copies)`.

## Not proven

- A heading holding punctuation gets an anchor that is only lower case with hyphens for spaces;
  GitHub also drops punctuation. No scenario covers it.
- A copy path naming a folder (`.`, `rules/`) passes the configuration check; the sync then fails
  writing it.

## Measured facts a later step relies on

- Built `dist/cli.js`, run on a scratch copy of claude-code's seven copies with a
  `note-copies.config.ts` (`syncCommand: 'pnpm sync:vault-copies'`) against the real vault,
  checks them in sync (exit 0) on 2026-12-10: claude-code can switch to the package by writing
  that file and replacing its two scripts.
- `@stryker-mutator/core` 10.1.1 imports `typescript` at run time, hence `typescript@6.0.3` in
  devDependencies; its vitest runner 10.1.1 kills mutants under nested `describe` blocks with no
  patch (357 then 443 mutants, 0 survived).

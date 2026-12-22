# note-copies — what is always true

This file MUST contain what is always true in this project — every ruling the code and the work
follow, and how to do what every session does — and it MUST NOT contain the work not done yet
(`plan.md`), what a session leaves for the next (`handoff.md`), or history (`git log`).

`plan.md` and `handoff.md` stay on the owner's machine, untracked and ignored: the repository is
public (owner, 2026-12-12).

## The owner's rulings

- One tool for every repository, built from claude-code's `vault-copies` (2026-12-09).
- Its name is `@thyi/note-copies`, its commands `note-copies copy sync` and
  `note-copies copy check` (2026-12-09, 2026-12-22): they answer in the one shape of `@thyi/command-line`,
  defined in `src/contracts/command-line.ts`. Named "note-copies", not "vault-copies": in deploy-platform "vault" names a
  1Password vault.
- A link to a note no copy holds becomes the note's file name, as plain text, even when the
  link has an alias (2026-12-09, 2026-12-11).
- Its tests run on the real disk, with no fake file system (2026-12-09).
- Installed per repository as a development dependency, kept current by Renovate, never installed
  globally; run by each repository's pre-commit hook, never in CI, where the vault is not
  (2026-12-09).
- Published to npm (renovate-setup's `AGENTS.md`, 2026-12-10), released by the release pipeline
  `release-it-config`'s setup wrote (`pnpm dlx @thyi/release-it-config project setup --target npm`,
  2026-12-10): a `feat`, `fix`, `perf`, `revert` or breaking change pushed to `main` cuts a
  release once CI passes; the release workflow is never edited by hand, the setup writes it.
- The GitHub repository and the npm package are public (2026-12-12): npm's free tier publishes
  no private package (docs.npmjs.com/creating-and-publishing-private-packages, read
  2026-12-12), and a public repository gives the package npm's provenance.
- Its behaviors are specified in `prd.json`, each scenario a Given/When/Then its test runs, built
  without the `verify` skill's round process, under claude-code's `rules/code-architecture.md` and
  `rules/naming-conventions.md` (2026-12-10).
- Every test is seen failing on its assertion before its code is written; a failure on a missing
  module is no red (2026-12-10).

## Every session

| Action                                                                                                         | Command                                                            |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Check everything: type check, lint, tests, mutation testing (100% killed), build, format                       | `pnpm verify`                                                      |
| Format and fix what the linter can, with `@thyi/oxc-config`'s presets (`oxc-config project setup`, 2026-12-10) | `pnpm format`, `pnpm lint`                                         |
| Validate the specification                                                                                     | `node ~/.claude/skills/dev__prd/bin/prd.ts spec validate prd.json` |
| Record the contract after a deliberate change, then write its page                                             | `pnpm contract:record`, `pnpm exec contract reference generate`    |
| Preview the next release, changing nothing                                                                     | `pnpm release:dry`                                                 |
| Publish by hand the release npm does not hold yet, from a terminal at its tag                                  | `pnpm release:first-publish`                                       |
| Mutate the files a change touches only                                                                         | `pnpm exec stryker run --mutate <file>,<file>`                     |

- A test is named by its slice id, `Scenario: <scenario>` verbatim from `prd.json`, then its
  label (`describe` › `describe` › `it`).
- A slice of `prd.json` that a change amends goes back to `in-progress`, and to `done` in the
  commit that builds it.
- A commit message follows the shared commitlint rules the commit-msg hook checks: a header of at
  most 50 characters with a lower-case subject, body lines of at most 72.
- A decision about one file is `<file>.decisions.json` beside it; the package's own are in
  `package.decisions.json`.

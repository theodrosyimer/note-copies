# Note Copies

`@thyi/note-copies` copies notes of the owner's vault one way into a repository, and refuses a copy
that differs from its note.

## Use it in a repository

Write `note-copies.config.ts` at the repository's root:

```ts
import {
  convertToClaudeCodeRule,
  convertToRepositoryPage,
  defineNoteCopies,
} from '@thyi/note-copies'

export default defineNoteCopies({
  // optional: the command the failures name, by default `pnpm exec note-copies copy sync`
  syncCommand: 'pnpm sync:vault-copies',
  copies: [
    {
      note: 'programming/20261103131500-code-architecture.md', // from the vault's folder
      copy: 'rules/code-architecture.md', // from the repository's root
      converter: convertToClaudeCodeRule,
    },
    {
      note: '@inbox/20261029120640-caching-rules.md',
      copy: 'docs/caching.md',
      converter: convertToRepositoryPage,
    },
  ],
})
```

Two converters:

- `convertToClaudeCodeRule`: a Claude Code rule, the note's body under a frontmatter holding only
  `paths:`, made from the note's `claude-code-paths:` (none when the note has no such key).
- `convertToRepositoryPage`: a page, the note's body without its frontmatter; a `[[wiki-link]]` to
  a note the repository copies becomes a relative link to that copy, one to a note it does not copy
  becomes the note's file name as plain text, and code is left as it is.

Then, from the repository's root:

```sh
note-copies copy check  # refuse a copy that is not what its note gives
note-copies copy sync   # write each copy that differs from its note
```

Each answers one line of JSON on standard output, or its text with `--text`, and exits 0 when it did
what it says, 1 on an error, 2 on a call it cannot read. Every option, answer and error code:
[docs/contract-reference.md](docs/contract-reference.md).

- The vault is the folder `NOTES_VAULT` names (absolute, or starting with `~/`), else
  `~/Dropbox/notes`.
- On a machine without the vault, `ALLOW_MISSING_NOTES_VAULT=1` lets the check pass, and its
  answer says it checked nothing.
- List the copies in the formatter's ignore list, `ignorePatterns` in `oxfmt.config.ts`: a copy
  keeps its note's bytes, and the formatter would rewrite it.

What each command does, scenario by scenario: [prd.json](prd.json). The decisions behind them sit
beside the file each is about, as `*.decisions.json`.

## Development

```sh
pnpm install
pnpm verify   # type check, tests, mutation testing (100% killed), build, format check
```

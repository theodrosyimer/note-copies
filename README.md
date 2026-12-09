# Note Copies

`@thyi/note-copies` copies notes of the owner's vault (`NOTES_VAULT`, else `~/Dropbox/notes`) one
way into a repository, and refuses a copy that differs from its note.

Run from a repository's root:

```sh
note-copies          # check: exit 0 in sync, 1 on a fault, 3 when the vault folder is missing
note-copies --write  # sync: write each copy that differs from its note
```

The list of copies is still claude-code's, moved with the code from its
`fitness/single-source/vault-copies/`; what comes next is in `plan.md`. The behaviors and the
decisions behind them: `src/note-copies.decisions.json`.

## Development

```sh
pnpm install
pnpm verify   # type check, tests, build, format check
```

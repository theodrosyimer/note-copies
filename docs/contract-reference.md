<!-- Generated from src/architecture/public-contract.schema.json. Do not edit: change the contract, record it, and the pre-commit hook writes this page again. -->

# Contract reference of `@thyi/note-copies`

What `@thyi/note-copies`'s contract makes possible, and nothing else: this page is generated from its recorded contract.

## Command line

- **program**: note-copies
- **options**:
  - **text**:
    - **description**: Prints the answer for a person, in place of the JSON.
- **commands**:
  - **copy check**:
    - **writes**: nothing
    - **description**: Checks, from the repository's root, that each copy `note-copies.config.ts` lists is, byte for byte, what its converter gives from its note. Answers `{ checked }`, the copies checked; with `ALLOW_MISSING_NOTES_VAULT=1` on a machine without the vault, `{ checked: [], skipped }`, why it checked none.
    - **options**: `text`
    - **usage**: note-copies copy check [--text]
  - **copy sync**:
    - **writes**: project-files
    - **description**: Writes, from the repository's root, each copy `note-copies.config.ts` lists that is not what its converter gives from its note, creating its folders and replacing what it holds: a listed copy is this command's to write, and its note is where it is edited. Answers `{ written }`, each copy written with its note. Writes nothing while one note is missing or refused.
    - **options**: `text`
    - **usage**: note-copies copy sync [--text]
- **faults**:
  - **configuration-invalid**:
    - **problem**: The repository has no `note-copies.config.ts` at its root, or it cannot be loaded, or it is not what the package reads.
    - **see**: the problem, which names what is wrong in it
  - **copies-not-current**:
    - **problem**: At least one copy is not what its note gives. `failures` holds each, under the rule `copy-missing`, `copy-differs`, `note-missing` or `note-refused`.
    - **fix**: the fix of each failure
  - **notes-unusable**:
    - **problem**: The sync wrote nothing, because at least one note is missing or refused by its converter. `failures` holds each, under the rule `note-missing` or `note-refused`.
    - **fix**: the fix of each failure
  - **vault-missing**:
    - **problem**: The vault's folder does not exist.
    - **fix**: set `NOTES_VAULT` to the vault's folder
  - **vault-path-relative**:
    - **problem**: `NOTES_VAULT` is a relative path.
    - **fix**: set it to an absolute path or one starting with `~/`
  - **usage**:
    - **problem**: No command, an unknown one, an option or a word the command does not take, or one it needs and was not given.
    - **fix**: the usage the error names, that of the command, or of every command when none was read
  - **unexpected**:
    - **problem**: The command stopped on an error it does not handle: a bug, or a machine at fault.
    - **see**: standard error, which holds where it stopped
- **output**: The answer, one line of JSON on standard output: the value of the command, or `{ "error": { "code", "problem", "fix" } }`. With `--text`, the same for a person.
- **exitCodes**:
  - **0**: The command did what it says.
  - **1**: It refused, found what it looks for, or was stopped by one of its steps.
  - **2**: The error `usage`: the words of the call could not be read.
- **run**: pnpm exec note-copies copy check

## Configuration

A repository's `note-copies.config.ts`, at its root: what `defineNoteCopies` takes, exported by default.

| Field                | Type                        | Required | Description                                                                                                                                                        |
| -------------------- | --------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `syncCommand`        | string, not empty           | no       | The command the failures of `copy check` give as their fix: the one the repository runs the sync with.                                                             |
| `copies`             | array of object, at least 1 | yes      | The copies of the repository, at least one.                                                                                                                        |
| `copies[].note`      | string, not empty           | yes      | The note, by its path from the vault's folder, never outside it.                                                                                                   |
| `copies[].copy`      | string, not empty           | yes      | The file the copy is, by its path from the repository's root, never outside it, and listed once.                                                                   |
| `copies[].converter` | any                         | yes      | What makes the copy from the note: `convertToClaudeCodeRule` or `convertToRepositoryPage`, which the package exports, or a function of the same type, `Converter`. |

## Converters

- **convertToClaudeCodeRule**: A Claude Code rule: the note's body under a frontmatter holding only `paths:`, made from the note's `claude-code-paths:`, and no frontmatter when the note has no such key.
- **convertToRepositoryPage**: A page of the repository: the note's body without its frontmatter, a `[[wiki-link]]` to a note the repository copies made a relative link to that copy, one to any other note its file name as plain text.

## Environment variables

- **NOTES_VAULT**: The vault's folder, absolute or starting with `~/`. Without it, `~/Dropbox/notes`.
- **ALLOW_MISSING_NOTES_VAULT**: `1`, and no other value, lets `copy check` pass on a machine without the vault, saying it checked nothing.

// src/contracts/command-line.ts
//
// The command line's words: its commands and the faults they answer, made by `@thyi/command-line`'s
// `defineCommandLine`. The CLI (`src/cli.ts`) reads them from here and the contract records them,
// so the contract reference and the program cannot say different things.

import { defineCommandLine } from '@thyi/command-line'

export const COMMAND_LINE = {
  ...defineCommandLine({
    program: 'note-copies',
    commands: {
      'copy check': {
        writes: 'nothing',
        description:
          "Checks, from the repository's root, that each copy `note-copies.config.ts` lists is, byte for byte, what its converter gives from its note. Answers `{ checked }`, the copies checked; with `ALLOW_MISSING_NOTES_VAULT=1` on a machine without the vault, `{ checked: [], skipped }`, why it checked none.",
      },
      'copy sync': {
        writes: 'project-files',
        description:
          "Writes, from the repository's root, each copy `note-copies.config.ts` lists that is not what its converter gives from its note, creating its folders and replacing what it holds: a listed copy is this command's to write, and its note is where it is edited. Answers `{ written }`, each copy written with its note. Writes nothing while one note is missing or refused.",
      },
    },
    faults: {
      'configuration-invalid': {
        problem:
          'The repository has no `note-copies.config.ts` at its root, or it cannot be loaded, or it is not what the package reads.',
        see: 'the problem, which names what is wrong in it',
      },
      'copies-not-current': {
        problem:
          'At least one copy is not what its note gives. `failures` holds each, under the rule `copy-missing`, `copy-differs`, `note-missing` or `note-refused`.',
        fix: 'the fix of each failure',
      },
      'notes-unusable': {
        problem:
          'The sync wrote nothing, because at least one note is missing or refused by its converter. `failures` holds each, under the rule `note-missing` or `note-refused`.',
        fix: 'the fix of each failure',
      },
      'vault-missing': {
        problem: "The vault's folder does not exist.",
        fix: "set `NOTES_VAULT` to the vault's folder",
      },
      'vault-path-relative': {
        problem: '`NOTES_VAULT` is a relative path.',
        fix: 'set it to an absolute path or one starting with `~/`',
      },
    },
  }),
  run: 'pnpm exec note-copies copy check',
} as const

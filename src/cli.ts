#!/usr/bin/env node
// src/cli.ts
//
// The note copies' command line, run from the repository's root:
//
//   note-copies [--write]
//
// Without --write it is the check; with --write it is the sync, which writes each rule from its
// vault note. The vault is NOTES_VAULT, else ~/Dropbox/notes. Exit statuses (note-copies-answer.ts):
// 0 in sync or written, 1 a fault, 3 the vault folder is missing — on a machine without the vault
// (CI, another computer) the check passes only with ALLOW_MISSING_NOTES_VAULT=1, and then says it
// skipped.

import { answerNoteCopies } from '#/note-copies-answer'

const answer = answerNoteCopies(
  process.cwd(),
  process.env,
  process.argv.includes('--write') ? 'write' : 'check',
)

process.stdout.write(answer.output)
process.exitCode = answer.exit

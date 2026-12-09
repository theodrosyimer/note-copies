// src/note-copies-answer.ts
//
// What the note-copies command prints and its exit status, from note-copies.ts's report:
// - 0, printing nothing: every copy is its note's rule (check), or every copy that differed was
//   written, one `wrote <rule> from <note>` line each (write);
// - 1: each fault as `<file>:<line>: <message>` (a drifted, missing or refused copy), or a relative
//   NOTES_VAULT;
// - 3 (MISSING_VAULT_EXIT): the vault folder is missing, so nothing was compared or written. In check
//   mode, ALLOW_MISSING_NOTES_VAULT=1 turns that into 0 with a `skipped:` line, never a silent pass;
//   write mode has nothing to write from and refuses whatever it says.

import type { NoteCopiesMode } from '#/note-copies'
import { runNoteCopies } from '#/note-copies'
import {
  ALLOW_MISSING_NOTES_VAULT_VARIABLE,
  DEFAULT_NOTES_VAULT,
  NOTES_VAULT_VARIABLE,
} from '#/note-copy-list'

export type NoteCopiesAnswer = { readonly output: string; readonly exit: number }

export const MISSING_VAULT_EXIT = 3

const describeLines = (lines: ReadonlyArray<string>): string =>
  lines.map((line) => `${line}\n`).join('')

const answerMissingVault = (
  folder: string,
  environment: Readonly<Record<string, string | undefined>>,
  mode: NoteCopiesMode,
): NoteCopiesAnswer => {
  const missing = `the notes vault ${folder} is missing`
  const setVault = `set ${NOTES_VAULT_VARIABLE} to the vault's folder (default ${DEFAULT_NOTES_VAULT})`

  if (mode === 'write')
    return {
      output: `${missing}, so the vault copies cannot be written from it: ${setVault}\n`,
      exit: MISSING_VAULT_EXIT,
    }

  if (environment[ALLOW_MISSING_NOTES_VAULT_VARIABLE] === '1')
    return {
      output: `skipped: ${missing} and ${ALLOW_MISSING_NOTES_VAULT_VARIABLE}=1, so the vault copies were not checked against it\n`,
      exit: 0,
    }

  return {
    output: `${missing}, so the vault copies cannot be checked against it: ${setVault}, or set ${ALLOW_MISSING_NOTES_VAULT_VARIABLE}=1 to skip this check on a machine without the vault\n`,
    exit: MISSING_VAULT_EXIT,
  }
}

export const answerNoteCopies = (
  root: string,
  environment: Readonly<Record<string, string | undefined>>,
  mode: NoteCopiesMode,
): NoteCopiesAnswer => {
  const report = runNoteCopies(root, environment, mode)

  switch (report._tag) {
    case 'NoteCopiesInSync':
      return { output: '', exit: 0 }
    case 'NoteCopiesWritten':
      return {
        output: describeLines(report.written.map(({ rule, note }) => `wrote ${rule} from ${note}`)),
        exit: 0,
      }
    case 'NoteCopiesFaulted':
      return {
        output: describeLines(
          report.faults.map(({ file, line, message }) => `${file}:${String(line)}: ${message}`),
        ),
        exit: 1,
      }
    case 'NotesVaultRelative':
      return {
        output: `${NOTES_VAULT_VARIABLE} is ${report.value}, a relative path: set it to an absolute path or one starting with ~/\n`,
        exit: 1,
      }
    case 'NotesVaultMissing':
      return answerMissingVault(report.folder, environment, mode)
  }
}

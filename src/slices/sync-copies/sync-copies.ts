// src/slices/sync-copies/sync-copies.ts
//
// `note-copies sync`: writes each copy the configuration lists that differs from what its converter
// gives from its note, creating its folders, and prints `wrote <copy> from <note>` for each; a copy
// already equal is left untouched. While any note is missing or refused it writes nothing at all
// and prints the faults, exiting 1. A missing vault exits 3 whatever ALLOW_MISSING_NOTES_VAULT
// says, since the sync has nothing to write from.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import type { NoteCopiesConfiguration } from '#/shared/note-copies-configuration.schema'
import type { CommandAnswer, ExpectedCopy } from '#/shared/read-notes'
import {
  MISSING_VAULT_EXIT,
  describeFaults,
  describeRelativeVault,
  readNotes,
} from '#/shared/read-notes'
import type { Environment } from '#/shared/resolve-vault-folder'
import { DEFAULT_NOTES_VAULT, NOTES_VAULT_VARIABLE } from '#/shared/resolve-vault-folder'

const writeCopy = (root: string, copy: ExpectedCopy): ReadonlyArray<string> => {
  const copyPath = join(root, copy.copy)
  const text = `${copy.frontmatter}${copy.body}`

  if (existsSync(copyPath) && readFileSync(copyPath, 'utf8') === text) return []

  mkdirSync(dirname(copyPath), { recursive: true })
  writeFileSync(copyPath, text)

  return [`wrote ${copy.copy} from ${copy.notePath}\n`]
}

export const runSync = ({
  root,
  environment,
  configuration,
}: {
  readonly root: string
  readonly environment: Environment
  readonly configuration: NoteCopiesConfiguration
}): CommandAnswer => {
  const read = readNotes(environment, configuration)

  switch (read._tag) {
    case 'NotesVaultRelative':
      return { output: describeRelativeVault(read.value), exit: 1 }
    case 'NotesVaultMissing':
      return {
        output: `the notes vault ${read.folder} is missing, so the note copies cannot be written from it: set ${NOTES_VAULT_VARIABLE} to the vault's folder (default ${DEFAULT_NOTES_VAULT})\n`,
        exit: MISSING_VAULT_EXIT,
      }
    case 'NotesRead':
      if (read.faults.length > 0) return { output: describeFaults(read.faults), exit: 1 }

      return { output: read.expected.flatMap((copy) => writeCopy(root, copy)).join(''), exit: 0 }
  }
}
